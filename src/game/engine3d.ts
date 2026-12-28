import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildCharacterRig, type CharacterRig } from '../three/characterBuilder';
import { createCharacterMaterials, type CharacterMaterialSet } from '../three/materials';
import { createProceduralTextures, type ProceduralTexturePack } from '../three/textures';
import { CHARACTER_MAP, type CharacterId } from '../three/types';
import {
  groundHeightAt,
  stepEnemyAI,
  stepPlayerKinematics,
  type EnemyState,
  type PlayerKinematics,
} from './physics';
import {
  buildBossVisual,
  buildWorldEnvironment,
  type BossVisual,
  type BuiltWorld,
} from './worldBuilder';
import {
  applyOutfitToCharacterSpec,
  attachEraOutfitGear,
  clampWeaponLevel,
  computeWeaponStats,
  getOutfitForWorld,
  type ThrowableStyle,
} from './eraOutfits';
import {
  TECH_SUPREME_BOSS,
  getBossForWorld,
  stepBossAI,
  type BossRuntimeState,
  type BossSpec,
  type TreasureSpec,
} from './treasuresAndBosses';
import {
  WORLD_MAP,
  computePlayerStats,
  computeSkyState,
  type QualityTier,
  type TechId,
  type WorldId,
} from './worldData';
import { createWorldTextures, type WorldTexturePack } from './worldTextures';

export type GameModeState = 'title' | 'playing' | 'paused' | 'gameover';
export type CameraViewMode = 'standard' | 'paysage';

export interface ActiveBossHud {
  id: string;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  isSupreme: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  timeOfDay: number;
  timeLabel: string;
  fps: number;
  questCollected: number;
  questTarget: number;
  treasuresOpened: number;
  treasuresTotal: number;
  activeBoss: ActiveBossHud | null;
  bossDefeatedHere: boolean;
  nearPrompt: string | null;
  playerX: number;
  playerZ: number;
  enemiesAlive: number;
  customGlbName: string | null;
  cameraViewMode: CameraViewMode;
  weaponName: string;
  throwableName: string;
  weaponLevel: number;
  throwCooldownPct: number;
}

export interface EngineCallbacks {
  onHudTick: (snap: HudSnapshot) => void;
  onGainEnergy: (amount: number, xp: number) => void;
  onQuestProgress: (worldId: WorldId, delta: number, kind: 'collect' | 'defeat' | 'scan') => void;
  onOpenTreasure: (treasure: TreasureSpec) => void;
  onBossDefeated: (boss: BossSpec) => void;
  onOpenPortal: () => void;
  onDefeat: () => void;
  onEnemyDefeated: () => void;
  onContextLost: () => void;
}

interface EnemyVisual {
  data: EnemyState;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
}

interface ProjectileItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  mesh: THREE.Mesh;
}

interface PlayerThrowItem {
  group: THREE.Group;
  style: ThrowableStyle;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  damage: number;
  color: number;
  returning: boolean;
  hitIds: Set<string>;
  disposables: Array<{ dispose: () => void }>;
}

interface ParticleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ChronoGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;
  private resizeObserver: ResizeObserver;

  private worldTextures: WorldTexturePack;
  private charTextures: ProceduralTexturePack;

  // Dynamic sky dome & lights
  private skyMat: THREE.ShaderMaterial;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private starsMesh: THREE.Points;
  private sunDisc: THREE.Mesh;
  private sunDisc2: THREE.Mesh;

  // Active world & hero
  private currentWorldId: WorldId;
  private builtWorld: BuiltWorld;
  private heroRoot: THREE.Group;
  private heroShadow: THREE.Mesh;
  private heroRig: CharacterRig | null = null;
  private heroMats: CharacterMaterialSet | null = null;
  private outfitCleanup: (() => void) | null = null;
  private customGlbHero: THREE.Object3D | null = null;
  private customGlbName: string | null = null;
  private heroId: CharacterId;
  private auraRing: THREE.Mesh;

  // Enemies, boss, projectiles, pooled particles
  private enemies: EnemyVisual[] = [];
  private bossSpec: BossSpec | null = null;
  private bossState: BossRuntimeState | null = null;
  private bossVisual: BossVisual | null = null;
  private projectiles: ProjectileItem[] = [];
  private playerThrows: PlayerThrowItem[] = [];
  private throwCooldown = 0;
  private readonly throwCooldownDuration = 0.55;
  private weaponLevels: Partial<Record<WorldId, number>> = {};
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleItem[] = [];
  private particleCursor = 0;

  // Simulation state
  private gameState: GameModeState = 'title';
  private quality: QualityTier;
  private timeOfDay: number;
  private autoCycleTime: boolean;
  private muted: boolean;
  private unlockedTechs: TechId[];
  private openedTreasures = new Set<string>();
  private defeatedBosses = new Set<string>();
  private player: PlayerKinematics;
  private hp = 100;
  private maxHp = 100;
  private hitstopTimer = 0;
  private trauma = 0;
  private elapsed = 0;
  private lastFrameMs = 0;
  private hudAccum = 0;
  private fpsSamples = 60;
  private frameId = 0;
  private disposed = false;

  // Camera orbit, zoom & Vue Paysage mode
  private cameraViewMode: CameraViewMode = 'standard';
  private camYaw = 0;
  private camPitch = 0.34;
  private camDist = 7.4;
  private paysageDist = 17.2;
  private dragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input hub
  private keys = new Set<string>();
  private jumpEdge = false;
  private attackEdge = false;
  private throwEdge = false;
  private interactEdge = false;
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private audioCtx: AudioContext | null = null;

  // Scratch math objects (zero GC in loop)
  private readonly _dummy = new THREE.Object3D();
  private readonly _vec = new THREE.Vector3();
  private readonly _goalCam = new THREE.Vector3();
  private readonly _lookGoal = new THREE.Vector3();
  private readonly _lookCur = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    initial: {
      worldId: WorldId;
      heroId: CharacterId;
      quality: QualityTier;
      timeOfDay: number;
      autoCycleTime: boolean;
      muted: boolean;
      unlockedTechs: TechId[];
      openedTreasures: string[];
      defeatedBosses: string[];
      weaponLevels?: Partial<Record<WorldId, number>>;
    },
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentWorldId = initial.worldId;
    this.heroId = initial.heroId;
    this.quality = initial.quality;
    this.timeOfDay = initial.timeOfDay;
    this.autoCycleTime = initial.autoCycleTime;
    this.muted = initial.muted;
    this.unlockedTechs = [...initial.unlockedTechs];
    this.openedTreasures = new Set(initial.openedTreasures);
    this.defeatedBosses = new Set(initial.defeatedBosses);
    this.weaponLevels = { ...(initial.weaponLevels ?? {}) };
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(this.targetPixelRatio());
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.quality !== 'basse';
    this.renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'game-canvas';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    });

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xb7cce0, 0.0115);

    // Mandatory Studio PMREM environment map for crisp reflections on water, cars, glass & armor
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.2, 260);
    this.camera.position.set(0, 6, 18);

    // Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.worldTextures = createWorldTextures(maxAniso);
    this.charTextures = createProceduralTextures(maxAniso);

    // Dynamic atmospheric Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x28568f) },
        uHorizonColor: { value: new THREE.Color(0xb7cce0) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 14), this.skyMat);
    this.scene.add(skyDome);

    // Sun discs (primary + twin sun for Aurelia-IV)
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(6.5, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff5d4, fog: false })
    );
    this.sunDisc2 = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xffa652, fog: false })
    );
    this.sunDisc2.visible = false;
    this.scene.add(this.sunDisc, this.sunDisc2);

    // Starfield fading in at night
    const starCount = 520;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(Math.random() * 0.85);
      const r = 165;
      starPos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
      starPos[i * 3 + 1] = Math.cos(ph) * r;
      starPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMesh = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe6f0ff, size: 0.9, transparent: true, opacity: 0 })
    );
    this.scene.add(this.starsMesh);

    // Warm/Cool 3-point lighting rig (1 shadow caster)
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
    this.sunLight.position.set(24, 34, 18);
    this.sunLight.castShadow = !this.isSoftwareGl && this.quality !== 'basse';
    const smSize = this.quality === 'haute' ? 2048 : 1024;
    this.sunLight.shadow.mapSize.set(smSize, smSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.camera.left = -36;
    this.sunLight.shadow.camera.right = 36;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x8fb5de, 0x3b4048, 0.72);
    this.rimLight = new THREE.DirectionalLight(0x8fc9ff, 0.65);
    this.rimLight.position.set(-18, 12, -24);
    this.scene.add(this.hemiLight, this.rimLight);

    // Pooled instanced particle ring buffer (zero GC!)
    const pCount = 80;
    const pGeo = new THREE.OctahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < pCount; i++) {
      this.particles.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 1 });
      this._dummy.position.set(0, -999, 0);
      this._dummy.scale.setScalar(0.001);
      this._dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.scene.add(this.particleMesh);

    // Pooled enemy projectiles
    const projGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const projMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a });
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(projGeo, projMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, life: 0, mesh });
    }

    // Hero container + contact shadow disc + Stellar tech aura ring
    this.heroRoot = new THREE.Group();
    this.heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 20),
      new THREE.MeshBasicMaterial({
        map: this.worldTextures.contactShadow,
        transparent: true,
        depthWrite: false,
      })
    );
    this.heroShadow.rotation.x = -Math.PI / 2;
    this.auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 })
    );
    this.auraRing.rotation.x = Math.PI / 2;
    this.auraRing.position.y = 0.08;
    this.auraRing.visible = false;
    this.heroRoot.add(this.auraRing);
    this.scene.add(this.heroRoot, this.heroShadow);

    // Initialize player kinematics
    const startWorld = WORLD_MAP[this.currentWorldId];
    const stats = computePlayerStats(this.unlockedTechs);
    this.maxHp = stats.maxHp;
    this.hp = stats.maxHp;
    this.player = {
      x: startWorld.spawnPos[0],
      y: groundHeightAt(this.currentWorldId, startWorld.spawnPos[0], startWorld.spawnPos[1]),
      z: startWorld.spawnPos[1],
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      jumpsUsed: 0,
      speedRatio: 0,
      attackTimer: 0,
      attackCooldown: 0,
      attackPhase: 'none',
      attackHitApplied: false,
      gaitPhase: 0,
      squashY: 1,
    };
    this._lookCur.set(this.player.x, this.player.y + 1.4, this.player.z);

    // Build hero + initial world
    this.rebuildHeroMesh();
    this.builtWorld = buildWorldEnvironment(startWorld, this.worldTextures, this.isSoftwareGl, this.charTextures);
    this.scene.add(this.builtWorld.root);
    this.syncOpenedTreasures();
    this.spawnEnemiesForWorld(this.currentWorldId);
    this.spawnBossForWorld(this.currentWorldId);
    this.setupComposer();
    this.applySkyAndLights();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastFrameMs = performance.now();
    this.syncBodyDataset();
    this.pushHudSnapshot();
    this.tick();
  }

  private targetPixelRatio(): number {
    if (this.isSoftwareGl || this.quality === 'basse') return 1;
    if (this.quality === 'moyenne') return Math.min(window.devicePixelRatio || 1, 1.5);
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  private setupComposer() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
    }
    if (this.isSoftwareGl || this.quality !== 'haute') return;

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(w / 2), Math.floor(h / 2)),
      0.32, // light tasteful bloom
      0.42,
      0.88
    );
    this.composer.addPass(this.bloomPass);
  }

  private rebuildHeroMesh() {
    if (this.outfitCleanup) {
      this.outfitCleanup();
      this.outfitCleanup = null;
    }
    if (this.heroRig) {
      this.heroRoot.remove(this.heroRig.root);
      this.heroRig.dispose();
      this.heroRig = null;
    }
    if (this.heroMats) {
      this.heroMats.dispose();
      this.heroMats = null;
    }
    if (this.customGlbHero) {
      this.heroRoot.remove(this.customGlbHero);
    }

    if (this.customGlbHero) {
      this.heroRoot.add(this.customGlbHero);
    } else {
      const outfit = getOutfitForWorld(this.currentWorldId);
      const spec = applyOutfitToCharacterSpec(CHARACTER_MAP[this.heroId], outfit);
      const mats = createCharacterMaterials(spec, 'peint', this.charTextures);
      const rig = buildCharacterRig(spec, mats, 'sculpte');
      rig.root.scale.setScalar(1.0);
      const wLevel = clampWeaponLevel(this.weaponLevels[this.currentWorldId]);
      this.outfitCleanup = attachEraOutfitGear(rig, outfit, wLevel);
      this.heroMats = mats;
      this.heroRig = rig;
      this.heroRoot.add(rig.root);
    }
    this.auraRing.visible = computePlayerStats(this.unlockedTechs).hasStellarAura;
  }

  public async loadCustomHeroGlb(file: File): Promise<string> {
    const url = URL.createObjectURL(file);
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(url);
      const model = gltf.scene;
      // Fit height to ~1.82m and ground bottom-center at y=0
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = size.y > 0.01 ? 1.82 / size.y : 1;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = !this.isSoftwareGl;
          child.receiveShadow = true;
        }
      });
      this.customGlbHero = model;
      this.customGlbName = file.name;
      this.rebuildHeroMesh();
      this.pushHudSnapshot();
      return file.name;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  public clearCustomHeroGlb() {
    if (!this.customGlbHero) return;
    this.heroRoot.remove(this.customGlbHero);
    this.customGlbHero = null;
    this.customGlbName = null;
    this.rebuildHeroMesh();
    this.pushHudSnapshot();
  }

  private syncOpenedTreasures() {
    for (const t of this.builtWorld.treasures) {
      if (this.openedTreasures.has(t.spec.id)) {
        t.opened = true;
        t.openProgress = 1;
        t.lidPivot.rotation.x = -Math.PI * 0.62;
        t.marker.visible = false;
        t.glowCore.visible = false;
        t.coreMat.emissiveIntensity = 0.25;
      } else {
        t.opened = false;
        t.openProgress = 0;
        t.lidPivot.rotation.x = 0;
        t.marker.visible = true;
        t.glowCore.visible = true;
        t.glowCore.position.y = 0.62;
        t.glowCore.scale.setScalar(1);
        t.coreMat.emissiveIntensity = 2.0;
      }
    }
  }

  private clearBoss() {
    if (this.bossVisual) {
      this.scene.remove(this.bossVisual.group);
      this.bossVisual.dispose();
      this.bossVisual = null;
    }
    this.bossSpec = null;
    this.bossState = null;
  }

  private spawnBossForWorld(worldId: WorldId, force = false) {
    this.clearBoss();
    const spec = getBossForWorld(worldId);
    if (!force && this.defeatedBosses.has(spec.id)) return;
    this.instantiateBoss(spec, false);
  }

  public summonBoss(isSupreme = false) {
    this.clearBoss();
    const spec = isSupreme ? TECH_SUPREME_BOSS : getBossForWorld(this.currentWorldId);
    this.instantiateBoss(spec, isSupreme);
    this.spawnParticles(spec.spawnPos[0], 2.5, spec.spawnPos[1], 24, spec.primaryColor, 7);
    this.playTone(135, 0.35, 'sawtooth', 0.06);
    this.pushHudSnapshot();
  }

  private instantiateBoss(spec: BossSpec, isSupreme: boolean) {
    const [bx, bz] = spec.spawnPos;
    const by = groundHeightAt(this.currentWorldId, bx, bz);
    const visual = buildBossVisual(spec);
    visual.group.position.set(bx, by, bz);
    this.scene.add(visual.group);
    this.bossSpec = spec;
    this.bossVisual = visual;
    this.bossState = {
      id: spec.id,
      x: bx,
      y: by,
      z: bz,
      homeX: bx,
      homeZ: bz,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      phase: 1,
      yaw: 0,
      aiState: 'idle',
      timer: 0.9,
      hitFlash: 0,
      koTimer: 0,
      defeated: false,
      isSupreme,
    };
  }

  private clearEnemies() {
    for (const e of this.enemies) {
      this.scene.remove(e.group);
      e.coreMat.dispose();
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private spawnEnemiesForWorld(worldId: WorldId) {
    this.clearEnemies();
    const spec = WORLD_MAP[worldId];
    const coords: Array<[number, number]> = [
      [5.5, -2.5],
      [-6.2, -10.5],
      [4.5, -14.5],
    ];
    for (let i = 0; i < 3; i++) {
      const archetype = spec.enemyArchetypes[i % spec.enemyArchetypes.length];
      const [ex, ez] = coords[i];
      const ey = groundHeightAt(worldId, ex, ez);
      const group = new THREE.Group();
      const baseColor =
        archetype === 'chaser' ? 0xef4444 : archetype === 'orbiter' ? 0xa855f7 : 0xf59e0b;
      const coreMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: new THREE.Color(baseColor),
        emissiveIntensity: 0.75,
        metalness: 0.55,
        roughness: 0.24,
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.85,
        roughness: 0.25,
      });
      const core = new THREE.Mesh(
        archetype === 'chaser'
          ? new THREE.OctahedronGeometry(0.62, 0)
          : archetype === 'orbiter'
          ? new THREE.DodecahedronGeometry(0.54, 0)
          : new THREE.ConeGeometry(0.48, 1.15, 6),
        coreMat
      );
      core.position.y = 1.15;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 8, 22), ringMat);
      ring.position.y = 1.15;
      ring.rotation.x = Math.PI * 0.35;
      const telegraphRing = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.25, 24),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      telegraphRing.rotation.x = -Math.PI / 2;
      telegraphRing.position.y = 0.08;
      telegraphRing.visible = false;
      group.add(core, ring, telegraphRing);
      group.position.set(ex, ey, ez);
      this.scene.add(group);

      this.enemies.push({
        data: {
          id: `${worldId}-enemy-${i}`,
          archetype,
          x: ex,
          y: ey,
          z: ez,
          homeX: ex,
          homeZ: ez,
          hp: archetype === 'chaser' ? 65 : 50,
          maxHp: archetype === 'chaser' ? 65 : 50,
          yaw: 0,
          state: 'patrol',
          timer: 0.6,
          hitFlash: 0,
          koTimer: 0,
        },
        group,
        core,
        ring,
        telegraphRing,
        coreMat,
      });
    }
  }

  public setWorld(worldId: WorldId) {
    if (this.currentWorldId === worldId) return;
    this.currentWorldId = worldId;
    this.scene.remove(this.builtWorld.root);
    this.builtWorld.disposables.forEach((d) => d.dispose());

    const spec = WORLD_MAP[worldId];
    this.timeOfDay = spec.defaultTimeOfDay;
    this.builtWorld = buildWorldEnvironment(spec, this.worldTextures, this.isSoftwareGl, this.charTextures);
    this.scene.add(this.builtWorld.root);
    this.syncOpenedTreasures();
    this.spawnEnemiesForWorld(worldId);
    this.spawnBossForWorld(worldId);

    // Match era preset hero unless custom GLB is loaded
    if (!this.customGlbHero) {
      this.heroId = spec.heroPreset;
      this.rebuildHeroMesh();
    }

    this.player.x = spec.spawnPos[0];
    this.player.z = spec.spawnPos[1];
    this.player.y = groundHeightAt(worldId, this.player.x, this.player.z);
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.yaw = Math.PI;
    this.camYaw = 0;
    this.applySkyAndLights();
    this.syncBodyDataset();
    this.pushHudSnapshot();
  }

  public setGameState(state: GameModeState) {
    this.gameState = state;
    if (state === 'playing') {
      this.keys.clear();
      this.dragging = false;
      const stats = computePlayerStats(this.unlockedTechs);
      if (this.hp <= 0) this.hp = stats.maxHp;
    }
    this.syncBodyDataset();
    this.pushHudSnapshot();
  }

  public setQuality(tier: QualityTier) {
    this.quality = tier;
    this.renderer.setPixelRatio(this.targetPixelRatio());
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && tier !== 'basse';
    this.sunLight.castShadow = !this.isSoftwareGl && tier !== 'basse';
    const smSize = tier === 'haute' ? 2048 : 1024;
    if (this.sunLight.shadow.mapSize.x !== smSize) {
      this.sunLight.shadow.mapSize.set(smSize, smSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
    this.setupComposer();
    this.syncBodyDataset();
  }

  public setHeroId(heroId: CharacterId) {
    this.heroId = heroId;
    if (!this.customGlbHero) this.rebuildHeroMesh();
  }

  public setTimeOfDay(hour: number, autoCycle?: boolean) {
    this.timeOfDay = ((hour % 24) + 24) % 24;
    if (typeof autoCycle === 'boolean') this.autoCycleTime = autoCycle;
    this.applySkyAndLights();
    this.pushHudSnapshot();
  }

  public getTimeOfDay(): number {
    return this.timeOfDay;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public setUnlockedTechs(techs: TechId[]) {
    this.unlockedTechs = [...techs];
    const stats = computePlayerStats(this.unlockedTechs);
    if (stats.maxHp > this.maxHp) {
      this.hp += stats.maxHp - this.maxHp;
    }
    this.maxHp = stats.maxHp;
    this.auraRing.visible = stats.hasStellarAura;
    this.pushHudSnapshot();
  }

  public setWeaponLevels(levels: Partial<Record<WorldId, number>>) {
    const prevCur = clampWeaponLevel(this.weaponLevels[this.currentWorldId]);
    this.weaponLevels = { ...levels };
    const nextCur = clampWeaponLevel(this.weaponLevels[this.currentWorldId]);
    if (nextCur !== prevCur && !this.customGlbHero) {
      this.rebuildHeroMesh();
      this.spawnParticles(this.player.x, this.player.y + 1.35, this.player.z, 18, 0xfbbf24, 5.5);
      this.playTone(587, 0.16, 'triangle', 0.05);
      this.playTone(880, 0.22, 'sine', 0.05);
    }
    this.pushHudSnapshot();
  }

  public setCameraViewMode(mode: CameraViewMode) {
    this.cameraViewMode = mode;
    this.syncBodyDataset();
    this.pushHudSnapshot();
  }

  public toggleCameraViewMode(): CameraViewMode {
    const next: CameraViewMode = this.cameraViewMode === 'standard' ? 'paysage' : 'standard';
    this.setCameraViewMode(next);
    return next;
  }

  public resetProgress() {
    this.openedTreasures.clear();
    this.defeatedBosses.clear();
    this.unlockedTechs = [];
    this.weaponLevels = {};
    this.clearPlayerThrows();
    if (!this.customGlbHero) this.rebuildHeroMesh();
    this.syncOpenedTreasures();
    this.spawnBossForWorld(this.currentWorldId, true);
    this.pushHudSnapshot();
  }

  public respawnPlayer() {
    const spec = WORLD_MAP[this.currentWorldId];
    this.hp = this.maxHp;
    this.player.x = spec.spawnPos[0];
    this.player.z = spec.spawnPos[1];
    this.player.y = groundHeightAt(this.currentWorldId, this.player.x, this.player.z);
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.clearPlayerThrows();
    this.spawnEnemiesForWorld(this.currentWorldId);
    this.setGameState('playing');
  }

  // Virtual touch controls
  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = Math.max(-1, Math.min(1, x));
    this.virtualMoveY = Math.max(-1, Math.min(1, y));
  }
  public triggerVirtualJump() {
    this.jumpEdge = true;
  }
  public triggerVirtualAttack() {
    this.attackEdge = true;
  }
  public triggerVirtualThrow() {
    this.throwEdge = true;
  }
  public triggerVirtualInteract() {
    this.interactEdge = true;
  }

  private applySkyAndLights() {
    const spec = WORLD_MAP[this.currentWorldId];
    const sky = computeSkyState(this.timeOfDay, spec);

    this.sunLight.color.setHex(sky.sunColor);
    this.sunLight.intensity = sky.keyIntensity;
    this.hemiLight.color.setHex(sky.hemiSkyColor);
    this.hemiLight.groundColor.setHex(sky.hemiGroundColor);
    this.hemiLight.intensity = sky.hemiIntensity;
    this.scene.environmentIntensity = 0.22 + sky.dayFactor * 0.78;
    this.renderer.toneMappingExposure = sky.exposure;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(sky.fogColor);
      this.scene.fog.density =
        this.currentWorldId === 'prehistoire'
          ? 0.0145
          : this.currentWorldId === 'aurelia'
          ? 0.0135
          : 0.011;
    }

    const topCol =
      this.currentWorldId === 'aurelia'
        ? new THREE.Color(0x52211d).lerp(new THREE.Color(0xc46d45), sky.dayFactor)
        : this.currentWorldId === 'cryos'
        ? new THREE.Color(0x061b30).lerp(new THREE.Color(0x63a4cc), sky.dayFactor)
        : this.currentWorldId === 'sylvaria'
        ? new THREE.Color(0x051c17).lerp(new THREE.Color(0x3a8272), sky.dayFactor)
        : new THREE.Color(0x071026).lerp(new THREE.Color(0x2d7fd6), sky.dayFactor);

    this.skyMat.uniforms.uTopColor.value.copy(topCol);
    this.skyMat.uniforms.uHorizonColor.value.setHex(sky.fogColor);

    // Sun position
    const elRad = (sky.sunElevationDeg * Math.PI) / 180;
    const azRad = (sky.sunAzimuthDeg * Math.PI) / 180;
    const sDist = 140;
    const sx = Math.cos(elRad) * Math.sin(azRad) * sDist;
    const sy = Math.sin(elRad) * sDist;
    const sz = Math.cos(elRad) * Math.cos(azRad) * sDist;
    this.sunDisc.position.set(sx, Math.max(-18, sy), sz);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(
      sky.dayFactor > 0.1 ? sky.sunColor : 0xdde8ff
    );
    // Twin sun on Aurelia-IV
    this.sunDisc2.visible = this.currentWorldId === 'aurelia';
    if (this.sunDisc2.visible) {
      this.sunDisc2.position.set(sx * 0.85 + 22, Math.max(8, sy + 14), sz * 0.9);
    }

    // Directional light tracks above hero for crisp shadows
    this.sunLight.position.set(
      this.player.x + Math.cos(azRad) * 26,
      Math.max(12, Math.abs(Math.sin(elRad)) * 38 + 10),
      this.player.z + Math.sin(azRad) * 24
    );
    this.sunLight.target.position.set(this.player.x, this.player.y, this.player.z);
    this.sunLight.target.updateMatrixWorld();

    // Stars fade in at night
    (this.starsMesh.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - sky.dayFactor * 1.45);

    // Streetlamps & building windows glow up at dusk/night
    for (const lm of this.builtWorld.lampEmissiveMats) {
      lm.emissiveIntensity = 0.25 + sky.lampGlow * 2.1;
    }
    for (const bm of this.builtWorld.buildingEmissiveMats) {
      bm.emissiveIntensity = this.currentWorldId === 'futur' ? 0.65 + sky.lampGlow * 1.4 : 0.08 + sky.lampGlow * 1.15;
    }
  }

  private spawnParticles(x: number, y: number, z: number, count: number, colorHex: number, speed = 4.5) {
    (this.particleMesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * spd;
      p.vy = 2.0 + Math.random() * 4.0;
      p.vz = Math.sin(a) * spd;
      p.life = 0.45 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.scale = 0.7 + Math.random() * 0.8;
    }
  }

  private playTone(freq: number, dur = 0.14, type: OscillatorType = 'triangle', vol = 0.04) {
    if (this.muted) return;
    try {
      if (!this.audioCtx) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctor) this.audioCtx = new Ctor();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.65), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onContextMenu = (e: MouseEvent) => {
    if (this.gameState === 'playing') {
      e.preventDefault();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      if (code === 'Space') this.jumpEdge = true;
      if (code === 'KeyF') this.attackEdge = true;
      if (code === 'KeyG') this.throwEdge = true;
      if (code === 'KeyV') this.toggleCameraViewMode();
      if (code === 'KeyE') this.interactEdge = true;
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.dragging = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.gameState !== 'playing') return;
    if (e.button === 2) {
      e.preventDefault();
      this.throwEdge = true;
      return;
    }
    this.dragging = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.gameState !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
    this.camYaw -= dx * 0.006;
    this.camPitch = Math.max(0.14, Math.min(1.05, this.camPitch + dy * 0.005));
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button === 2) return;
    if (this.dragging && !this.dragMoved && this.gameState === 'playing') {
      this.attackEdge = true;
    }
    this.dragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.gameState !== 'playing') return;
    if (this.cameraViewMode === 'paysage') {
      this.paysageDist = Math.max(10, Math.min(28, this.paysageDist + e.deltaY * 0.01));
    } else {
      this.camDist = Math.max(4.5, Math.min(14.5, this.camDist + e.deltaY * 0.006));
    }
  };

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      this.bloomPass?.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
    }
  }

  private syncBodyDataset() {
    document.body.dataset.state = this.gameState;
    document.body.dataset.world = this.currentWorldId;
    document.body.dataset.quality = this.quality;
    document.body.dataset.viewMode = this.cameraViewMode;
    document.body.dataset.playerX = this.player.x.toFixed(1);
    document.body.dataset.playerZ = this.player.z.toFixed(1);
  }

  private pushHudSnapshot(nearPrompt: string | null = null) {
    const spec = WORLD_MAP[this.currentWorldId];
    const outfit = getOutfitForWorld(this.currentWorldId);
    const sky = computeSkyState(this.timeOfDay, spec);
    const collected = this.builtWorld.beacons.filter((b) => b.collected).length;
    const alive = this.enemies.filter((e) => e.data.state !== 'ko').length;
    const treasuresOpened = this.builtWorld.treasures.filter((t) => t.opened).length;
    const worldBoss = getBossForWorld(this.currentWorldId);

    let activeBoss: ActiveBossHud | null = null;
    if (this.bossSpec && this.bossState && !this.bossState.defeated) {
      const dist = Math.hypot(this.bossState.x - this.player.x, this.bossState.z - this.player.z);
      if (dist < 28 || this.bossState.hp < this.bossState.maxHp || this.bossState.isSupreme) {
        activeBoss = {
          id: this.bossSpec.id,
          name: this.bossSpec.name,
          title: this.bossSpec.title,
          hp: Math.max(0, Math.round(this.bossState.hp)),
          maxHp: this.bossSpec.maxHp,
          phase: this.bossState.phase,
          isSupreme: this.bossState.isSupreme,
        };
      }
    }

    this.callbacks.onHudTick({
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      timeOfDay: this.timeOfDay,
      timeLabel: sky.timeLabel,
      fps: Math.round(this.fpsSamples),
      questCollected: collected,
      questTarget: spec.quest.targetCount,
      treasuresOpened,
      treasuresTotal: this.builtWorld.treasures.length,
      activeBoss,
      bossDefeatedHere: this.defeatedBosses.has(worldBoss.id),
      nearPrompt,
      playerX: Math.round(this.player.x),
      playerZ: Math.round(this.player.z),
      enemiesAlive: alive,
      customGlbName: this.customGlbName,
      cameraViewMode: this.cameraViewMode,
      weaponName: outfit.weaponName,
      throwableName: outfit.throwableName,
      weaponLevel: clampWeaponLevel(this.weaponLevels[this.currentWorldId]),
      throwCooldownPct: Math.max(0, Math.min(1, this.throwCooldown / this.throwCooldownDuration)),
    });
  }

  private animateWorldProps(dt: number) {
    // Flowing water bump shimmer
    if (this.builtWorld.waterMat && this.builtWorld.waterMat.bumpMap) {
      this.builtWorld.waterMat.bumpMap.offset.x = (this.elapsed * 0.045) % 1;
      this.builtWorld.waterMat.bumpMap.offset.y = (this.elapsed * 0.03) % 1;
    }

    // Animated vehicles (cars on Present roads, shuttles in Future sky)
    for (const v of this.builtWorld.vehicles) {
      let z = v.group.position.z + v.dir * v.speed * dt;
      if (z > v.range) z = -v.range;
      if (z < -v.range) z = v.range;
      v.group.position.z = z;
      v.group.position.x = v.laneX;
      v.group.position.y = v.flying
        ? v.baseY + Math.sin(this.elapsed * 2.1 + v.phase) * 0.55
        : v.baseY;
    }

    // Walking sculpted human era inhabitants (full articulated body/arm/leg gait)
    for (const n of this.builtWorld.npcs) {
      const s = Math.sin(this.elapsed * n.speed + n.phase);
      const c = Math.cos(this.elapsed * n.speed + n.phase);
      if (n.axis === 'z') {
        n.group.position.z = n.homeZ + s * n.span;
        n.group.rotation.y = c >= 0 ? 0 : Math.PI;
      } else {
        n.group.position.x = n.homeX + s * n.span;
        n.group.rotation.y = c >= 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      n.rig.applyPose('walk', this.elapsed * n.speed * 2.2 + n.phase);
    }

    // Rotating Temporal Portal & Quest Beacons
    this.builtWorld.portalRing.rotation.z += dt * 0.85;
    (this.builtWorld.portalCore.material as THREE.MeshBasicMaterial).opacity =
      0.38 + Math.sin(this.elapsed * 2.8) * 0.14;

    for (const b of this.builtWorld.beacons) {
      if (b.collected) continue;
      b.core.rotation.y += dt * 1.8;
      b.core.position.y = 1.45 + Math.sin(this.elapsed * 2.6 + b.x) * 0.18;
      b.ring.rotation.z -= dt * 1.4;
    }

    // Treasure chest idle shimmer & smooth hinged lid opening
    for (const t of this.builtWorld.treasures) {
      if (!t.opened) {
        t.marker.rotation.y += dt * 2.2;
        t.marker.position.y = 1.85 + Math.sin(this.elapsed * 2.8 + t.x) * 0.16;
        t.glowCore.rotation.y += dt * 1.6;
      } else if (t.openProgress < 1) {
        t.openProgress = Math.min(1, t.openProgress + dt * 2.4);
        t.lidPivot.rotation.x = -Math.PI * 0.62 * t.openProgress;
        if (t.openProgress > 0.65) {
          t.glowCore.position.y = 0.62 + (t.openProgress - 0.65) * 2.8;
          t.glowCore.scale.setScalar(Math.max(0.01, 1 - (t.openProgress - 0.65) * 2.8));
        }
        if (t.openProgress >= 1) {
          t.glowCore.visible = false;
          t.marker.visible = false;
          t.coreMat.emissiveIntensity = 0.25;
        }
      }
    }

    // Cryos-9 Aurora ribbons & Prehistory volcano smoke
    for (let i = 0; i < this.builtWorld.auroraMeshes.length; i++) {
      const m = this.builtWorld.auroraMeshes[i];
      (m.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(this.elapsed * 0.9 + i) * 0.12;
      m.position.x = -10 + i * 12 + Math.sin(this.elapsed * 0.3 + i) * 3.5;
    }
    for (const sm of this.builtWorld.smokeMeshes) {
      const y = sm.baseY + ((this.elapsed * sm.speed + sm.phase * 4) % 24);
      sm.mesh.position.y = y;
      const sc = 0.7 + ((y - sm.baseY) / 24) * 1.8;
      sm.mesh.scale.setScalar(sc);
    }

    if (this.auraRing.visible) {
      this.auraRing.rotation.z += dt * 1.6;
    }
  }

  private stepSimulation(dt: number) {
    // Hitstop freeze for tactile melee impact feel
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    const spec = WORLD_MAP[this.currentWorldId];
    const stats = computePlayerStats(this.unlockedTechs);

    // Optional automatic day/night progression (~1 game hour every 25s)
    if (this.autoCycleTime) {
      this.timeOfDay = (this.timeOfDay + dt * 0.04) % 24;
      this.applySkyAndLights();
    }

    // Slow regeneration with Optique tech
    if (stats.regenPerSec > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + stats.regenPerSec * dt);
    }

    // Gather movement input (WASD + ZQSD + Arrows + Touch virtual joystick)
    let forward = this.virtualMoveY;
    let right = this.virtualMoveX;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.keys.has('KeyZ')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.keys.has('KeyQ')) right -= 1;

    const prevPhase = this.player.attackPhase;
    const prevGrounded = this.player.grounded;

    this.player = stepPlayerKinematics(
      this.player,
      {
        forward,
        right,
        sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
        jumpJustPressed: this.jumpEdge,
        jumpHeld: this.keys.has('Space'),
        attackJustPressed: this.attackEdge,
        cameraYaw: this.camYaw,
        sprintMult: stats.sprintMult,
        maxJumps: stats.maxJumps,
      },
      this.currentWorldId,
      this.builtWorld.colliders,
      dt
    );

    if (prevGrounded && !this.player.grounded && this.player.vy > 3) {
      this.playTone(280, 0.12, 'sine', 0.035);
      this.spawnParticles(this.player.x, this.player.y + 0.15, this.player.z, 5, 0xe2e8f0, 2.2);
    }
    if (prevPhase === 'none' && this.player.attackPhase === 'windup') {
      this.playTone(420, 0.1, 'sawtooth', 0.025);
    }

    // Compute active weapon stats (scales melee + throw damage & reach with upgrade tier)
    const activeOutfit = getOutfitForWorld(this.currentWorldId);
    const activeWeaponStats = computeWeaponStats(
      stats.attackDamage,
      clampWeaponLevel(this.weaponLevels[this.currentWorldId])
    );

    if (this.throwCooldown > 0) {
      this.throwCooldown = Math.max(0, this.throwCooldown - dt);
    }

    // Handle throwable weapon launch [G / Right-Click / Lancer button]
    if (this.throwEdge && this.throwCooldown <= 0 && this.playerThrows.length < 4) {
      this.spawnPlayerThrow(activeOutfit, activeWeaponStats.throwDamage, activeWeaponStats.level);
      this.throwCooldown = this.throwCooldownDuration;
      this.player.attackPhase = 'active';
      this.player.attackTimer = 0.22;
      this.player.attackHitApplied = true;
    }

    // Apply melee hit detection on active weapon swing frames
    if (this.player.attackPhase === 'active' && !this.player.attackHitApplied) {
      this.player.attackHitApplied = true;
      let hitAny = false;
      const meleeReach = 3.4 + activeWeaponStats.reachBonus;
      for (const e of this.enemies) {
        if (e.data.state === 'ko') continue;
        const d = Math.hypot(e.data.x - this.player.x, e.data.z - this.player.z);
        if (d < meleeReach) {
          hitAny = true;
          this.damageEnemy(e, activeWeaponStats.meleeDamage, activeOutfit.throwColor);
        }
      }
      if (hitAny) {
        this.hitstopTimer = 0.045;
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.playTone(145, 0.14, 'square', 0.045);
      }

      // Check melee hit against active Final Boss
      if (this.bossState && this.bossSpec && !this.bossState.defeated) {
        const bd = Math.hypot(this.bossState.x - this.player.x, this.bossState.z - this.player.z);
        if (bd < 4.4 + activeWeaponStats.reachBonus) {
          this.damageBoss(activeWeaponStats.meleeDamage);
        }
      }
    }

    // Step active player-thrown projectiles
    this.stepPlayerThrows(dt);

    // Check Quest Beacons proximity / E collect
    let nearPrompt: string | null = null;
    for (const b of this.builtWorld.beacons) {
      if (b.collected) continue;
      const d = Math.hypot(b.x - this.player.x, b.z - this.player.z);
      if (d < 2.35) {
        b.collected = true;
        b.group.visible = false;
        this.spawnParticles(b.x, b.y + 1.3, b.z, 16, 0x38bdf8, 5);
        this.playTone(620, 0.22, 'triangle', 0.05);
        const reward = Math.round(20 * stats.energyGainMult);
        this.callbacks.onGainEnergy(reward, 35);
        if (spec.quest.kind !== 'defeat') {
          this.callbacks.onQuestProgress(this.currentWorldId, 1, spec.quest.kind);
        }
      }
    }

    // Check Treasure Chest proximity / [E] or auto-open on touch
    for (const t of this.builtWorld.treasures) {
      if (t.opened) continue;
      const td = Math.hypot(t.x - this.player.x, t.z - this.player.z);
      if (td < 3.4) {
        nearPrompt = `[E] Ouvrir trésor : ${t.spec.name}`;
      }
      if (td < 1.95 || (td < 3.4 && this.interactEdge)) {
        t.opened = true;
        t.openProgress = 0.01;
        this.openedTreasures.add(t.spec.id);
        this.spawnParticles(t.x, t.y + 1.2, t.z, 26, 0xfbbf24, 6.5);
        this.playTone(523, 0.14, 'triangle', 0.06);
        this.playTone(784, 0.26, 'sine', 0.055);
        this.callbacks.onOpenTreasure(t.spec);
      }
    }

    // Temporal Portal proximity prompt
    const portalDist = Math.hypot(
      spec.portalPos[0] - this.player.x,
      spec.portalPos[1] - this.player.z
    );
    if (portalDist < 3.9) {
      nearPrompt = '[E] Portail temporel — Époques & Planètes';
      if (this.interactEdge) {
        this.playTone(540, 0.24, 'sine', 0.05);
        this.callbacks.onOpenPortal();
      }
    }

    // Step Final Boss 2-Phase AI & Visuals
    if (this.bossState && this.bossSpec && this.bossVisual) {
      const bRes = stepBossAI(
        this.bossState,
        this.bossSpec,
        this.player.x,
        this.player.z,
        this.currentWorldId,
        dt
      );
      if (bRes.slamHitDamage > 0 && this.hp > 0) {
        this.hp = Math.max(0, this.hp - bRes.slamHitDamage);
        this.trauma = Math.min(1, this.trauma + 0.65);
        this.playTone(90, 0.28, 'sawtooth', 0.065);
        this.spawnParticles(this.bossState.x, this.bossState.y + 0.4, this.bossState.z, 24, 0xff4500, 8.5);
      }
      for (const dir of bRes.projectileDirs) {
        const slot = this.projectiles.find((p) => !p.active);
        if (slot) {
          slot.active = true;
          slot.x = this.bossState.x;
          slot.y = this.bossState.y + 2.2;
          slot.z = this.bossState.z;
          slot.vx = dir[0] * (this.bossState.phase === 2 ? 12.5 : 10.5);
          slot.vz = dir[1] * (this.bossState.phase === 2 ? 12.5 : 10.5);
          slot.life = 3.0;
          slot.mesh.visible = true;
        }
      }

      const bv = this.bossVisual;
      bv.group.position.set(this.bossState.x, this.bossState.y, this.bossState.z);
      bv.group.rotation.y = this.bossState.yaw;
      bv.core.rotation.y += dt * (this.bossState.phase === 2 ? 5.2 : 2.1);
      bv.halo.rotation.z += dt * (this.bossState.phase === 2 ? 2.4 : 0.9);
      const bob = Math.sin(this.elapsed * (this.bossState.phase === 2 ? 4.2 : 2.1)) * 0.2;
      const slamThrust = this.bossState.aiState === 'slam' ? 1.0 : this.bossState.aiState === 'windup_slam' ? -0.55 : 0;
      bv.leftFist.position.set(-1.75, 2.15 + bob + (slamThrust < 0 ? 1.15 : 0), 0.6 + slamThrust);
      bv.rightFist.position.set(1.75, 2.15 - bob + (slamThrust < 0 ? 1.15 : 0), 0.6 + slamThrust);
      bv.telegraphRing.visible = this.bossState.aiState === 'windup_slam' || this.bossState.aiState === 'slam';
      bv.pillar.visible = !this.bossState.defeated;
      if (this.bossState.hitFlash > 0) {
        bv.coreMat.emissive.setHex(0xffffff);
        bv.coreMat.emissiveIntensity = 3.0;
      } else {
        bv.coreMat.emissive.setHex(this.bossState.phase === 2 ? 0xff2a2a : this.bossSpec.primaryColor);
        bv.coreMat.emissiveIntensity = this.bossState.phase === 2 ? 2.2 : 1.45;
      }
      if (this.bossState.defeated) {
        const fade = Math.max(0.01, 1 - this.bossState.koTimer * 1.4);
        bv.group.scale.setScalar(this.bossSpec.scale * fade);
        if (this.bossState.koTimer > 0.72) bv.group.visible = false;
      }
    }

    // Step Enemies & Projectiles
    for (const e of this.enemies) {
      const res = stepEnemyAI(e.data, this.player.x, this.player.z, this.currentWorldId, dt, this.elapsed);
      if (res.hitPlayerDamage > 0 && this.hp > 0) {
        this.hp = Math.max(0, this.hp - res.hitPlayerDamage);
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.playTone(110, 0.2, 'sawtooth', 0.05);
        this.spawnParticles(this.player.x, this.player.y + 1.1, this.player.z, 10, 0xef4444, 4);
      }
      if (res.projectileDir) {
        const slot = this.projectiles.find((p) => !p.active);
        if (slot) {
          slot.active = true;
          slot.x = e.data.x;
          slot.y = e.data.y + 1.15;
          slot.z = e.data.z;
          slot.vx = res.projectileDir[0] * 11;
          slot.vz = res.projectileDir[1] * 11;
          slot.life = 2.6;
          slot.mesh.visible = true;
        }
      }

      // Sync visual mesh
      e.group.position.set(e.data.x, e.data.y, e.data.z);
      e.group.rotation.y = e.data.yaw;
      e.core.rotation.y += dt * (e.data.state === 'windup' ? 6 : 1.5);
      e.ring.rotation.z -= dt * 2.1;
      e.telegraphRing.visible = e.data.state === 'windup';
      if (e.data.hitFlash > 0) {
        e.coreMat.emissive.setHex(0xffffff);
        e.coreMat.emissiveIntensity = 2.4;
      } else {
        const col = e.data.archetype === 'chaser' ? 0xef4444 : e.data.archetype === 'orbiter' ? 0xa855f7 : 0xf59e0b;
        e.coreMat.emissive.setHex(col);
        e.coreMat.emissiveIntensity = e.data.state === 'windup' ? 1.8 : 0.72;
      }
      if (e.data.state === 'ko') {
        const fade = Math.max(0.01, 1 - e.data.koTimer * 2.2);
        e.group.scale.setScalar(fade);
        if (e.data.koTimer > 0.48) e.group.visible = false;
      }
    }

    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      const hitHero = Math.hypot(p.x - this.player.x, p.z - this.player.z) < 0.9;
      if (hitHero && this.hp > 0) {
        this.hp = Math.max(0, this.hp - 12);
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.playTone(130, 0.16, 'sawtooth', 0.045);
        p.active = false;
        p.mesh.visible = false;
      } else if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      }
    }

    if (this.hp <= 0 && this.gameState === 'playing') {
      this.setGameState('gameover');
      this.callbacks.onDefeat();
    }

    // Consume single-frame edges
    this.jumpEdge = false;
    this.attackEdge = false;
    this.throwEdge = false;
    this.interactEdge = false;

    // Update hero visuals & pose
    this.updateHeroVisuals();
    this.updateParticles(dt);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.16) {
      this.hudAccum = 0;
      this.syncBodyDataset();
      this.pushHudSnapshot(nearPrompt);
    }
  }

  private updateHeroVisuals() {
    this.heroRoot.position.set(this.player.x, this.player.y, this.player.z);
    this.heroRoot.rotation.y = this.player.yaw;
    const invSquash = 1 / Math.sqrt(Math.max(0.5, this.player.squashY));
    this.heroRoot.scale.set(invSquash, this.player.squashY, invSquash);

    const floorY = groundHeightAt(this.currentWorldId, this.player.x, this.player.z);
    this.heroShadow.position.set(this.player.x, floorY + 0.025, this.player.z);
    const heightGap = Math.max(0, this.player.y - floorY);
    this.heroShadow.scale.setScalar(Math.max(0.45, 1 - heightGap * 0.14));

    if (this.heroRig) {
      if (this.player.attackPhase !== 'none') {
        this.heroRig.applyPose('action', this.elapsed * 2.4);
      } else if (this.player.speedRatio > 0.12) {
        this.heroRig.applyPose('walk', this.player.gaitPhase * 0.52);
      } else {
        this.heroRig.applyPose('idle', this.elapsed);
      }
    }
  }

  private updateParticles(dt: number) {
    let any = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      any = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._dummy.position.set(0, -999, 0);
        this._dummy.scale.setScalar(0.001);
      } else {
        p.vy -= 9.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = p.scale * (p.life / p.maxLife);
        this._dummy.position.set(p.x, p.y, p.z);
        this._dummy.scale.setScalar(s);
        this._dummy.rotation.set(this.elapsed * 4, i, 0);
      }
      this._dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (any) this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  private updateCamera(dt: number) {
    if (this.gameState === 'title') {
      // Live world spline tour above the lively Present city framing the avenue & clock tower
      const a = this.elapsed * 0.14;
      const r = 13.5;
      this._goalCam.set(
        Math.sin(a) * r * 0.48,
        5.8 + Math.sin(a * 0.7) * 0.9,
        15.5 + Math.cos(a) * 2.5
      );
      this._lookGoal.set(0, 4.6, -18);
      const blend = 1 - Math.exp(-3.5 * dt);
      this.camera.position.lerp(this._goalCam, blend);
      this._lookCur.lerp(this._lookGoal, blend);
      this.camera.lookAt(this._lookCur);
      return;
    }

    // Smooth FOV transition between classic third-person and sweeping Vue Paysage
    const targetFov = this.cameraViewMode === 'paysage' ? 68 : 54;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    // Third-person damped follow camera (elevated panoramic vista in paysage mode)
    const activeDist = this.cameraViewMode === 'paysage' ? this.paysageDist : this.camDist;
    const activePitch = this.cameraViewMode === 'paysage' ? Math.max(0.42, this.camPitch + 0.14) : this.camPitch;
    const horiz = Math.cos(activePitch) * activeDist;
    const vert = Math.sin(activePitch) * activeDist + (this.cameraViewMode === 'paysage' ? 2.9 : 1.5);
    this._goalCam.set(
      this.player.x + Math.sin(this.camYaw) * horiz,
      Math.max(groundHeightAt(this.currentWorldId, this.player.x, this.player.z) + 1.0, this.player.y + vert),
      this.player.z + Math.cos(this.camYaw) * horiz
    );
    const lookAhead = this.cameraViewMode === 'paysage' ? 5.5 : 0;
    this._lookGoal.set(
      this.player.x - Math.sin(this.camYaw) * lookAhead,
      this.player.y + (this.cameraViewMode === 'paysage' ? 2.1 : 1.45),
      this.player.z - Math.cos(this.camYaw) * lookAhead
    );

    const k = this.isSoftwareGl ? 18 : 10;
    const blend = 1 - Math.exp(-k * dt);
    this.camera.position.lerp(this._goalCam, blend);
    this._lookCur.lerp(this._lookGoal, blend);

    // Trauma rotational shake
    if (this.trauma > 0.005) {
      const sh = this.trauma * this.trauma * 0.25;
      this._vec.set(
        (Math.random() - 0.5) * sh,
        (Math.random() - 0.5) * sh,
        0
      );
      this.camera.lookAt(this._lookCur.clone().add(this._vec));
      this.trauma = Math.max(0, this.trauma - dt * 1.8);
    } else {
      this.camera.lookAt(this._lookCur);
    }
  }

  private damageEnemy(e: EnemyVisual, dmg: number, sparkColor: number) {
    const spec = WORLD_MAP[this.currentWorldId];
    const stats = computePlayerStats(this.unlockedTechs);
    const d = Math.hypot(e.data.x - this.player.x, e.data.z - this.player.z) || 1;
    e.data.hp -= dmg;
    e.data.hitFlash = 0.16;
    e.data.x += ((e.data.x - this.player.x) / d) * 0.85;
    e.data.z += ((e.data.z - this.player.z) / d) * 0.85;
    this.spawnParticles(e.data.x, e.data.y + 1.1, e.data.z, 12, sparkColor, 5.5);
    if (e.data.hp <= 0) {
      e.data.state = 'ko';
      e.data.koTimer = 0;
      this.playTone(180, 0.28, 'triangle', 0.06);
      this.callbacks.onEnemyDefeated();
      const reward = Math.round(25 * stats.energyGainMult);
      this.callbacks.onGainEnergy(reward, 45);
      if (spec.quest.kind === 'defeat') {
        this.callbacks.onQuestProgress(this.currentWorldId, 1, 'defeat');
      }
    }
  }

  private damageBoss(dmg: number) {
    if (!this.bossState || !this.bossSpec || this.bossState.defeated) return;
    this.bossState.hp -= dmg;
    this.bossState.hitFlash = 0.15;
    this.hitstopTimer = 0.045;
    this.trauma = Math.min(1, this.trauma + 0.36);
    this.spawnParticles(this.bossState.x, this.bossState.y + 2.4, this.bossState.z, 18, 0xfbbf24, 6.5);
    this.playTone(115, 0.18, 'square', 0.055);
    if (this.bossState.hp <= 0) {
      this.bossState.hp = 0;
      this.bossState.defeated = true;
      this.bossState.aiState = 'ko';
      this.bossState.koTimer = 0;
      this.defeatedBosses.add(this.bossSpec.id);
      this.spawnParticles(this.bossState.x, this.bossState.y + 2.6, this.bossState.z, 36, this.bossSpec.accentColor, 9);
      this.playTone(523, 0.16, 'triangle', 0.06);
      this.playTone(659, 0.24, 'triangle', 0.06);
      this.callbacks.onBossDefeated(this.bossSpec);
    }
  }

  private clearPlayerThrows() {
    for (const th of this.playerThrows) {
      this.scene.remove(th.group);
      th.disposables.forEach((d) => d.dispose());
    }
    this.playerThrows = [];
  }

  private spawnPlayerThrow(outfit: ReturnType<typeof getOutfitForWorld>, damage: number, level: number) {
    const disposables: Array<{ dispose: () => void }> = [];
    const group = new THREE.Group();
    const color = level >= 5 ? 0xfbbf24 : outfit.throwColor;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.95 + (level - 1) * 0.42,
      metalness: 0.65,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.7,
      roughness: 0.35,
    });
    disposables.push(mat, darkMat);

    const addPart = (geo: THREE.BufferGeometry, m: THREE.Material) => {
      disposables.push(geo);
      const ms = new THREE.Mesh(geo, m);
      group.add(ms);
      return ms;
    };

    if (outfit.throwStyle === 'spear') {
      const shaft = addPart(new THREE.CylinderGeometry(0.032, 0.038, 1.35, 8), darkMat);
      shaft.rotation.x = Math.PI / 2;
      const tip = addPart(new THREE.ConeGeometry(0.088, 0.36, 5), mat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.76;
    } else if (outfit.throwStyle === 'boomerang') {
      const ring = addPart(new THREE.TorusGeometry(0.36, 0.055, 8, 22, Math.PI * 1.4), mat);
      ring.rotation.x = Math.PI / 2;
      const core = addPart(new THREE.OctahedronGeometry(0.14, 0), mat);
      core.scale.setScalar(1.1);
    } else if (outfit.throwStyle === 'baton') {
      const rod = addPart(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 10), darkMat);
      rod.rotation.x = Math.PI / 2;
      const tipA = addPart(new THREE.SphereGeometry(0.075, 10, 8), mat);
      tipA.position.z = 0.44;
      const tipB = addPart(new THREE.SphereGeometry(0.075, 10, 8), mat);
      tipB.position.z = -0.44;
    } else if (outfit.throwStyle === 'blade') {
      const blade = addPart(new THREE.BoxGeometry(0.12, 0.032, 0.82), mat);
      blade.position.z = 0.1;
      const guard = addPart(new THREE.BoxGeometry(0.36, 0.045, 0.07), darkMat);
      guard.position.z = -0.22;
    } else {
      // Glowing floating spore orb with orbital halo
      addPart(new THREE.IcosahedronGeometry(0.24, 1), mat);
      const halo = addPart(new THREE.TorusGeometry(0.36, 0.03, 6, 18), mat);
      halo.rotation.x = Math.PI / 3;
    }

    const scale = 1 + (level - 1) * 0.08;
    group.scale.setScalar(scale);

    // Base launch direction = hero facing, with gentle forward soft auto-aim toward closest target
    let dirX = Math.sin(this.player.yaw);
    let dirZ = Math.cos(this.player.yaw);
    let bestScore = 24;
    const considerTarget = (tx: number, tz: number) => {
      const dx = tx - this.player.x;
      const dz = tz - this.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2 || dist > 24) return;
      const dot = (dx / dist) * dirX + (dz / dist) * dirZ;
      if (dot > 0.55 && dist < bestScore) {
        bestScore = dist;
        dirX = dx / dist;
        dirZ = dz / dist;
      }
    };
    for (const e of this.enemies) {
      if (e.data.state !== 'ko') considerTarget(e.data.x, e.data.z);
    }
    if (this.bossState && !this.bossState.defeated) {
      considerTarget(this.bossState.x, this.bossState.z);
    }

    const speed =
      outfit.throwStyle === 'orb'
        ? 16
        : outfit.throwStyle === 'boomerang'
        ? 21
        : 24;
    const vy =
      outfit.throwStyle === 'orb' || outfit.throwStyle === 'boomerang'
        ? 0.4
        : 2.8;

    const startX = this.player.x + dirX * 0.85;
    const startY = this.player.y + 1.35;
    const startZ = this.player.z + dirZ * 0.85;
    group.position.set(startX, startY, startZ);
    group.rotation.y = Math.atan2(dirX, dirZ);
    this.scene.add(group);

    this.playerThrows.push({
      group,
      style: outfit.throwStyle,
      x: startX,
      y: startY,
      z: startZ,
      vx: dirX * speed,
      vy,
      vz: dirZ * speed,
      age: 0,
      maxAge: outfit.throwStyle === 'boomerang' ? 1.55 : 1.45,
      damage,
      color,
      returning: false,
      hitIds: new Set<string>(),
      disposables,
    });
    this.spawnParticles(startX, startY, startZ, 6, color, 3.0);
    this.playTone(outfit.throwStyle === 'boomerang' ? 520 : 660, 0.14, 'triangle', 0.045);
  }

  private stepPlayerThrows(dt: number) {
    for (let i = this.playerThrows.length - 1; i >= 0; i--) {
      const th = this.playerThrows[i];
      th.age += dt;
      let remove = th.age >= th.maxAge;

      if (th.style === 'boomerang') {
        if (th.age >= 0.62 && !th.returning) {
          th.returning = true;
          th.hitIds.clear(); // can hit again on return swing!
        }
        if (th.returning) {
          const rx = this.player.x - th.x;
          const rz = this.player.z - th.z;
          const dist = Math.hypot(rx, rz);
          if (dist < 1.35) {
            remove = true;
          } else {
            const retSpd = 23;
            th.vx = (rx / dist) * retSpd;
            th.vz = (rz / dist) * retSpd;
            th.y += (this.player.y + 1.3 - th.y) * Math.min(1, dt * 7);
          }
        }
        th.x += th.vx * dt;
        th.z += th.vz * dt;
        th.group.rotation.y += dt * 16;
      } else if (th.style === 'orb') {
        th.x += th.vx * dt;
        th.z += th.vz * dt;
        th.y += Math.sin(th.age * 8) * dt * 0.6;
        th.group.rotation.y += dt * 6;
        th.group.rotation.z += dt * 5;
      } else {
        // True parabolic gravity arc for spears, batons & throwing blades
        th.vy -= 9.2 * dt;
        th.x += th.vx * dt;
        th.y += th.vy * dt;
        th.z += th.vz * dt;
        if (th.style === 'spear') {
          th.group.rotation.y = Math.atan2(th.vx, th.vz);
          const horizSpd = Math.hypot(th.vx, th.vz) || 1;
          th.group.rotation.x = -Math.atan2(th.vy, horizSpd);
        } else {
          th.group.rotation.y = Math.atan2(th.vx, th.vz);
          th.group.rotation.x += dt * 15;
        }
        const groundY = groundHeightAt(this.currentWorldId, th.x, th.z);
        if (th.y <= groundY + 0.12) {
          this.spawnParticles(th.x, groundY + 0.25, th.z, 8, th.color, 3.2);
          remove = true;
        }
      }

      th.group.position.set(th.x, th.y, th.z);

      // Hit enemies
      if (!remove) {
        for (const e of this.enemies) {
          if (e.data.state === 'ko' || th.hitIds.has(e.data.id)) continue;
          if (Math.hypot(e.data.x - th.x, e.data.z - th.z) < 1.65) {
            th.hitIds.add(e.data.id);
            this.damageEnemy(e, th.damage, th.color);
            this.playTone(260, 0.1, 'square', 0.04);
            if (th.style !== 'boomerang') {
              remove = true;
              break;
            }
          }
        }
      }

      // Hit Final Boss
      if (!remove && this.bossState && this.bossSpec && !this.bossState.defeated) {
        if (!th.hitIds.has(this.bossState.id) && Math.hypot(this.bossState.x - th.x, this.bossState.z - th.z) < 2.95) {
          th.hitIds.add(this.bossState.id);
          this.damageBoss(th.damage);
          if (th.style !== 'boomerang') remove = true;
        }
      }

      if (remove) {
        this.scene.remove(th.group);
        th.disposables.forEach((d) => d.dispose());
        this.playerThrows.splice(i, 1);
      }
    }
  }

  private renderFrame() {
    if (this.composer && !this.isSoftwareGl && this.quality === 'haute') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;
    if (rawDt > 0.002) {
      this.fpsSamples = this.fpsSamples * 0.9 + (1 / rawDt) * 0.1;
    }

    if (this.gameState !== 'paused') {
      this.animateWorldProps(dt);
      if (this.gameState === 'playing') {
        this.stepSimulation(dt);
      } else {
        this.updateHeroVisuals();
      }
      this.updateCamera(dt);
    }

    this.renderFrame();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);

    this.builtWorld.disposables.forEach((d) => d.dispose());
    this.clearEnemies();
    this.clearPlayerThrows();
    this.clearBoss();
    this.worldTextures.dispose();
    this.charTextures.dispose();
    this.outfitCleanup?.();
    this.heroRig?.dispose();
    this.heroMats?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
