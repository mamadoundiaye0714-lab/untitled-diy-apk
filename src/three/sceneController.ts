import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCharacterRig, type CharacterRig } from './characterBuilder';
import { createCharacterMaterials, type CharacterMaterialSet } from './materials';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import {
  CHARACTER_MAP,
  LIGHTING_PRESETS,
  type CameraPreset,
  type CharacterId,
  type FinishMode,
  type LightingMode,
  type PoseMode,
  type SculptStyle,
} from './types';

export type AppMode = 'atelier' | 'story';

export interface SceneState {
  mode: AppMode;
  characterId: CharacterId;
  finish: FinishMode;
  pose: PoseMode;
  lighting: LightingMode;
  style: SculptStyle;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  muted: boolean;
  accentHex?: string;
  cameraResetTick?: number;
}

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [1.45, 1.38, 3.72], target: [0, 0.86, 0] },
  buste: { pos: [0.46, 1.62, 1.15], target: [0, 1.48, 0] },
  profil: { pos: [3.15, 1.32, 0.25], target: [0, 0.88, 0] },
  dos: { pos: [-1.18, 1.46, -3.45], target: [0, 0.88, 0] },
};

const STORY_CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [1.38, 1.56, 4.92], target: [0, 0.42, 0] },
  buste: { pos: [0.98, 1.66, 3.25], target: [0, 0.92, 0] },
  profil: { pos: [2.85, 1.5, 3.35], target: [0, 0.46, 0] },
  dos: { pos: [-1.55, 1.62, -4.15], target: [0, 0.48, 0] },
};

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

export class ChronoAtelierController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTexturePack;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private dustMesh: THREE.InstancedMesh;
  private dustSeeds: Array<{ angle: number; radius: number; y: number; speed: number; phase: number }>;
  private plinthGroup: THREE.Group;
  private astrolabeOuter: THREE.Mesh | null = null;
  private astrolabeInner: THREE.Mesh | null = null;
  private haloRingMat: THREE.MeshBasicMaterial | null = null;
  private crystalMat: THREE.MeshPhysicalMaterial | null = null;
  private crystals: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];
  private actorRoot: THREE.Group;
  private currentRig: CharacterRig | null = null;
  private currentMats: CharacterMaterialSet | null = null;
  private state: SceneState;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTickMs = 0;
  private elapsed = 0;
  private resizeObserver: ResizeObserver;
  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;
  private audioCtx: AudioContext | null = null;

  // Scratch math helpers (zero GC inside animation loop)
  private readonly _dummy = new THREE.Object3D();
  private readonly _bgColor = new THREE.Color();

  private onContextLost?: () => void;

  constructor(container: HTMLElement, initialState: SceneState, onContextLost?: () => void) {
    this.container = container;
    this.state = { ...initialState };
    this.onContextLost = onContextLost;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLost?.();
    });

    this.scene = new THREE.Scene();
    const lightPreset = LIGHTING_PRESETS[initialState.lighting];
    this.scene.background = new THREE.Color(lightPreset.bg);
    this.scene.fog = new THREE.FogExp2(lightPreset.fog, lightPreset.fogDensity);

    // Studio environment reflection map via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    const startMap = initialState.mode === 'story' ? STORY_CAMERA_TARGETS : CAMERA_TARGETS;
    const startCam = startMap[initialState.cameraPreset];
    this.camera.position.set(...startCam.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...startCam.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 7.2;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.autoRotate = !this.isSoftwareGl && initialState.autoRotate;
    this.controls.autoRotateSpeed = 0.8;
    this.controls.addEventListener('start', () => {
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });
    this.controls.update();

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // 3-point warm/cool studio lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      lightPreset.hemiSky,
      lightPreset.hemiGround,
      lightPreset.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(lightPreset.keyColor, lightPreset.keyIntensity);
    this.keyLight.position.set(...lightPreset.keyPos);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 14;
    const d = 2.4;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(lightPreset.fillColor, lightPreset.fillIntensity);
    this.fillLight.position.set(-3.2, 2.1, 2.4);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(lightPreset.rimColor, lightPreset.rimIntensity);
    this.rimLight.position.set(...lightPreset.rimPos);
    this.scene.add(this.rimLight);

    // Sculpted Atelier Floor & Astrolabe Plinth
    this.plinthGroup = this.buildAtelierStage();
    this.scene.add(this.plinthGroup);

    // Subtle floating golden motes (InstancedMesh)
    const dustCount = 42;
    const dustGeo = new THREE.OctahedronGeometry(0.012, 0);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xe6c788,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    this.dustMesh.frustumCulled = false;
    this.dustSeeds = [];
    for (let i = 0; i < dustCount; i++) {
      this.dustSeeds.push({
        angle: (i / dustCount) * Math.PI * 2 + (i % 5) * 0.4,
        radius: 1.0 + ((i * 73) % 100) / 55,
        y: 0.25 + ((i * 37) % 100) / 48,
        speed: 0.08 + ((i * 19) % 10) * 0.012,
        phase: i * 1.1,
      });
    }
    this.scene.add(this.dustMesh);

    this.actorRoot = new THREE.Group();
    this.scene.add(this.actorRoot);

    this.applyLighting(initialState.lighting);
    this.rebuildCharacter();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTickMs = performance.now();
    this.tick();
  }

  private buildAtelierStage(): THREE.Group {
    const group = new THREE.Group();

    // Seamless circular floor fading into horizon fog
    const floorGeo = new THREE.CircleGeometry(22, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x626b7a,
      map: this.textures.floorGrain,
      roughness: 0.9,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    group.add(floor);

    // Sculpted LatheGeometry stepped pedestal (top surface flush at y = 0)
    const plinthProfile = [
      new THREE.Vector2(0, -0.18),
      new THREE.Vector2(1.48, -0.18),
      new THREE.Vector2(1.48, -0.12),
      new THREE.Vector2(1.38, -0.09),
      new THREE.Vector2(1.24, -0.09),
      new THREE.Vector2(1.18, -0.03),
      new THREE.Vector2(1.12, 0),
      new THREE.Vector2(0, 0),
    ];
    const plinthGeo = new THREE.LatheGeometry(plinthProfile, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1d2129,
      roughness: 0.72,
      metalness: 0.18,
      bumpMap: this.textures.plinthStoneBump,
      bumpScale: 0.004,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.receiveShadow = true;
    group.add(plinth);

    // Top engraved Chrono Astrolabe dial (slightly offset +0.002 to avoid z-fighting)
    const dialGeo = new THREE.CircleGeometry(1.11, 64);
    const dialMat = new THREE.MeshStandardMaterial({
      color: 0xdedad2,
      map: this.textures.plinthDialColor,
      roughness: 0.6,
      metalness: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dial = new THREE.Mesh(dialGeo, dialMat);
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.002;
    dial.receiveShadow = true;
    group.add(dial);

    // Outer beveled brass rim ring
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc2964b,
      metalness: 0.92,
      roughness: 0.26,
      anisotropy: 0.6,
    });
    const rim1 = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.024, 12, 72), brassMat);
    rim1.rotation.x = Math.PI / 2;
    rim1.position.y = -0.006;
    group.add(rim1);

    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.018, 10, 72), brassMat);
    rim2.rotation.x = Math.PI / 2;
    rim2.position.y = -0.118;
    group.add(rim2);

    // Soft radial contact shadow directly beneath the sculpted character
    const shadowGeo = new THREE.CircleGeometry(0.66, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.01;
    group.add(contactShadow);

    // Subtle luminous era-tinted halo ring inset around plinth base
    const haloGeo = new THREE.RingGeometry(1.48, 1.62, 72);
    this.haloRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.state.accentHex ?? '#67c8e0'),
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloRing = new THREE.Mesh(haloGeo, this.haloRingMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = -0.172;
    group.add(haloRing);

    // Distant Chrono Sanctuary: 4 sculpted tapered classical stone pillars
    const pillarProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.25, 0.22),
      new THREE.Vector2(0.21, 0.34),
      new THREE.Vector2(0.19, 1.9),
      new THREE.Vector2(0.16, 3.15),
      new THREE.Vector2(0.22, 3.26),
      new THREE.Vector2(0.29, 3.42),
      new THREE.Vector2(0.3, 3.55),
      new THREE.Vector2(0, 3.55),
    ];
    const pillarGeo = new THREE.LatheGeometry(pillarProfile, 20);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x252a35,
      roughness: 0.82,
      metalness: 0.14,
      bumpMap: this.textures.plinthStoneBump,
      bumpScale: 0.005,
    });
    const pillarAngles = [-2.55, -2.02, -1.12, -0.59];
    for (const ang of pillarAngles) {
      const px = Math.cos(ang) * 5.2;
      const pz = Math.sin(ang) * 5.2;
      const col = new THREE.Mesh(pillarGeo, pillarMat);
      col.position.set(px, -0.18, pz);
      col.receiveShadow = true;
      group.add(col);

      // Brass band collar on each sculpted pillar
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.014, 8, 24), brassMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(px, 2.95, pz);
      group.add(band);
    }

    // Distant sculpted Chrono Archway & counter-rotating celestial astrolabe rings
    const archGroup = new THREE.Group();
    archGroup.position.set(0, -0.18, -6.8);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e28,
      roughness: 0.88,
      metalness: 0.1,
    });
    const outerArch = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.15, 14, 64, Math.PI), archMat);
    outerArch.position.y = 0.7;
    archGroup.add(outerArch);

    const brassArc = new THREE.Mesh(new THREE.TorusGeometry(3.36, 0.022, 8, 64, Math.PI), brassMat);
    brassArc.position.y = 0.7;
    archGroup.add(brassArc);

    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 18), archMat);
      col.position.set(s * 3.55, 0.45, 0);
      archGroup.add(col);
    }
    group.add(archGroup);

    // Floating counter-rotating sanctuary astrolabe rings
    const astroAnchor = new THREE.Group();
    astroAnchor.position.set(0, 1.95, -5.85);
    this.astrolabeOuter = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.028, 10, 72),
      brassMat
    );
    astroAnchor.add(this.astrolabeOuter);

    this.astrolabeInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.02, 10, 64),
      brassMat
    );
    this.astrolabeInner.rotation.x = Math.PI * 0.28;
    astroAnchor.add(this.astrolabeInner);
    group.add(astroAnchor);

    // 6 sculpted floating Chrono crystal shards framing the sanctuary
    this.crystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(this.state.accentHex ?? '#67c8e0'),
      emissive: new THREE.Color(this.state.accentHex ?? '#67c8e0'),
      emissiveIntensity: 0.72,
      roughness: 0.15,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const crystalGeo = new THREE.OctahedronGeometry(0.12, 0);
    const cAngles = [-2.72, -2.28, -1.8, -1.34, -0.86, -0.42];
    this.crystals = [];
    for (let i = 0; i < cAngles.length; i++) {
      const a = cAngles[i];
      const rad = i % 2 === 0 ? 3.55 : 4.15;
      const baseY = 0.75 + (i % 3) * 0.55;
      const mesh = new THREE.Mesh(crystalGeo, this.crystalMat);
      mesh.scale.set(0.62, 1.85, 0.62);
      mesh.position.set(Math.cos(a) * rad, baseY, Math.sin(a) * rad);
      group.add(mesh);
      this.crystals.push({
        mesh,
        baseY,
        phase: i * 1.15,
        speed: 0.9 + (i % 3) * 0.22,
      });
    }

    return group;
  }

  private playChime(freq = 520) {
    if (this.state.muted) return;
    try {
      if (!this.audioCtx) {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtor) this.audioCtx = new AudioCtor();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // Audio unavailable
    }
  }

  private applyLighting(mode: LightingMode) {
    const preset = LIGHTING_PRESETS[mode];
    this._bgColor.setHex(preset.bg);
    this.scene.background = this._bgColor.clone();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(preset.fog);
      this.scene.fog.density = preset.fogDensity;
    }
    this.keyLight.color.setHex(preset.keyColor);
    this.keyLight.intensity = preset.keyIntensity;
    this.keyLight.position.set(...preset.keyPos);

    this.hemiLight.color.setHex(preset.hemiSky);
    this.hemiLight.groundColor.setHex(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;

    this.rimLight.color.setHex(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.rimLight.position.set(...preset.rimPos);

    this.fillLight.color.setHex(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;
    this.renderer.toneMappingExposure = preset.exposure;
  }

  private rebuildCharacter() {
    if (this.currentRig) {
      this.actorRoot.remove(this.currentRig.root);
      this.currentRig.dispose();
      this.currentRig = null;
    }
    if (this.currentMats) {
      this.currentMats.dispose();
      this.currentMats = null;
    }

    const spec = CHARACTER_MAP[this.state.characterId];
    const mats = createCharacterMaterials(spec, this.state.finish, this.textures);
    const rig = buildCharacterRig(spec, mats, this.state.style);
    rig.applyPose(this.state.pose, this.elapsed);

    this.currentMats = mats;
    this.currentRig = rig;
    this.actorRoot.add(rig.root);

    // Expose live state on body for clean automated checks
    document.body.dataset.character = this.state.characterId;
    document.body.dataset.style = this.state.style;
    document.body.dataset.finish = this.state.finish;
    document.body.dataset.pose = this.state.pose;
    document.body.dataset.lighting = this.state.lighting;
  }

  public updateState(next: SceneState) {
    const prev = this.state;
    this.state = { ...next };

    if (
      prev.characterId !== next.characterId ||
      prev.finish !== next.finish ||
      prev.style !== next.style
    ) {
      this.rebuildCharacter();
      if (prev.characterId !== next.characterId) {
        this.playChime(next.characterId === 'lyra' ? 590 : next.characterId === 'torg' ? 360 : next.characterId === 'sora' ? 510 : 450);
      } else if (prev.style !== next.style) {
        this.playChime(next.style === 'sculpte' ? 620 : 320);
      }
    }

    if (prev.lighting !== next.lighting) {
      this.applyLighting(next.lighting);
    }

    if (prev.accentHex !== next.accentHex && next.accentHex) {
      if (this.haloRingMat) this.haloRingMat.color.set(next.accentHex);
      if (this.crystalMat) {
        this.crystalMat.color.set(next.accentHex);
        this.crystalMat.emissive.set(next.accentHex);
      }
      const dMat = this.dustMesh.material as THREE.MeshBasicMaterial;
      dMat.color.set(next.accentHex);
    }

    if (
      prev.cameraPreset !== next.cameraPreset ||
      prev.mode !== next.mode ||
      prev.cameraResetTick !== next.cameraResetTick
    ) {
      this.setCameraPreset(next.cameraPreset);
    }

    document.body.dataset.pose = next.pose;
    document.body.dataset.mode = next.mode;
    this.controls.autoRotate = !this.isSoftwareGl && next.autoRotate;
  }

  public setCameraPreset(preset: CameraPreset) {
    const map = this.state.mode === 'story' ? STORY_CAMERA_TARGETS : CAMERA_TARGETS;
    const target = map[preset];
    if (this.isSoftwareGl) {
      this.camera.position.set(...target.pos);
      this.controls.target.set(...target.target);
      this.controls.update();
      this.camGoalPos = null;
      this.camGoalTarget = null;
    } else {
      this.camGoalPos = new THREE.Vector3(...target.pos);
      this.camGoalTarget = new THREE.Vector3(...target.target);
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const nowMs = performance.now();
    const rawDt = Math.max(0, (nowMs - this.lastTickMs) / 1000);
    this.lastTickMs = nowMs;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.currentRig) {
      this.currentRig.applyPose(this.state.pose, this.elapsed);
    }

    // Subtle slow ambient turntable rotation when autoRotate is on
    if (this.state.autoRotate && this.isSoftwareGl) {
      this.actorRoot.rotation.y += dt * 0.25;
    }

    // Smooth camera preset damping
    if (this.camGoalPos && this.camGoalTarget) {
      const alpha = 1 - Math.exp(-6.5 * dt);
      this.camera.position.lerp(this.camGoalPos, alpha);
      this.controls.target.lerp(this.camGoalTarget, alpha);
      if (this.camera.position.distanceTo(this.camGoalPos) < 0.01) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    // Animate celestial sanctuary astrolabe rings & floating era crystals
    if (this.astrolabeOuter) {
      this.astrolabeOuter.rotation.z = this.elapsed * 0.11;
      this.astrolabeOuter.rotation.x = Math.sin(this.elapsed * 0.18) * 0.08;
    }
    if (this.astrolabeInner) {
      this.astrolabeInner.rotation.y = -this.elapsed * 0.18;
      this.astrolabeInner.rotation.z = -this.elapsed * 0.09;
    }
    for (let i = 0; i < this.crystals.length; i++) {
      const c = this.crystals[i];
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * c.speed + c.phase) * 0.14;
      c.mesh.rotation.y = this.elapsed * 0.55 + c.phase;
    }

    // Animate drifting golden motes in place (zero GC)
    for (let i = 0; i < this.dustSeeds.length; i++) {
      const s = this.dustSeeds[i];
      const a = s.angle + this.elapsed * s.speed;
      const y = s.y + Math.sin(this.elapsed * 0.7 + s.phase) * 0.14;
      this._dummy.position.set(Math.cos(a) * s.radius, y, Math.sin(a) * s.radius);
      this._dummy.rotation.set(this.elapsed * 0.4 + s.phase, a, 0);
      const scale = 0.65 + Math.sin(this.elapsed * 1.4 + s.phase) * 0.35;
      this._dummy.scale.setScalar(scale);
      this._dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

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
    this.controls.dispose();

    if (this.currentRig) {
      this.currentRig.dispose();
      this.currentRig = null;
    }
    if (this.currentMats) {
      this.currentMats.dispose();
      this.currentMats = null;
    }
    this.textures.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
