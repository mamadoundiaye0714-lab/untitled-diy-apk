import * as THREE from 'three';

export interface ProceduralTexturePack {
  plinthDialColor: THREE.CanvasTexture;
  plinthStoneBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  metalBrushBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  floorGrain: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Chrono Astrolabe plinth dial (SRGB color map)
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = 1024;
  dialCanvas.height = 1024;
  const dctx = dialCanvas.getContext('2d')!;
  const cx = 512;
  const cy = 512;

  const baseGrad = dctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  baseGrad.addColorStop(0, '#2c313b');
  baseGrad.addColorStop(0.55, '#252932');
  baseGrad.addColorStop(0.88, '#1f232b');
  baseGrad.addColorStop(1, '#191c22');
  dctx.fillStyle = baseGrad;
  dctx.fillRect(0, 0, 1024, 1024);

  // Subtle carved stone mottling
  const rand = seededRand(42);
  for (let i = 0; i < 650; i++) {
    const rx = rand() * 1024;
    const ry = rand() * 1024;
    const rad = 6 + rand() * 28;
    const alpha = 0.015 + rand() * 0.025;
    dctx.fillStyle = rand() > 0.5 ? `rgba(220,210,195,${alpha})` : `rgba(8,10,14,${alpha})`;
    dctx.beginPath();
    dctx.arc(rx, ry, rad, 0, Math.PI * 2);
    dctx.fill();
  }

  // Concentric engraved brass rings
  const rings = [
    { r: 472, w: 6, c: 'rgba(208, 169, 98, 0.85)' },
    { r: 446, w: 2, c: 'rgba(208, 169, 98, 0.55)' },
    { r: 392, w: 3, c: 'rgba(208, 169, 98, 0.72)' },
    { r: 368, w: 1.5, c: 'rgba(182, 146, 86, 0.45)' },
    { r: 236, w: 2.5, c: 'rgba(208, 169, 98, 0.5)' },
    { r: 120, w: 2, c: 'rgba(208, 169, 98, 0.35)' },
  ];
  for (const ring of rings) {
    dctx.strokeStyle = ring.c;
    dctx.lineWidth = ring.w;
    dctx.beginPath();
    dctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    dctx.stroke();
  }

  // Compass radial lines
  dctx.strokeStyle = 'rgba(208, 169, 98, 0.25)';
  dctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dctx.beginPath();
    dctx.moveTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
    dctx.lineTo(cx + Math.cos(a) * 392, cy + Math.sin(a) * 392);
    dctx.stroke();
  }

  // Minute graduations
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = major ? 446 : 458;
    const r1 = 472;
    dctx.strokeStyle = major ? 'rgba(232, 196, 122, 0.9)' : 'rgba(208, 169, 98, 0.5)';
    dctx.lineWidth = major ? 3 : 1.5;
    dctx.beginPath();
    dctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    dctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    dctx.stroke();
  }

  // Roman numerals around the astrolabe ring
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  dctx.fillStyle = 'rgba(232, 198, 130, 0.88)';
  dctx.font = '600 26px Georgia, serif';
  dctx.textAlign = 'center';
  dctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    dctx.save();
    dctx.translate(cx + Math.cos(a) * 419, cy + Math.sin(a) * 419);
    dctx.rotate(a + Math.PI / 2);
    dctx.fillText(numerals[i], 0, 0);
    dctx.restore();
  }

  // Subtle central hourglass emblem
  dctx.strokeStyle = 'rgba(208, 169, 98, 0.42)';
  dctx.lineWidth = 2.5;
  dctx.beginPath();
  dctx.moveTo(cx - 48, cy - 68);
  dctx.lineTo(cx + 48, cy - 68);
  dctx.lineTo(cx - 48, cy + 68);
  dctx.lineTo(cx + 48, cy + 68);
  dctx.closePath();
  dctx.stroke();

  const plinthDialColor = new THREE.CanvasTexture(dialCanvas);
  plinthDialColor.colorSpace = THREE.SRGBColorSpace;
  plinthDialColor.anisotropy = aniso;

  // 2. Plinth stone bump (linear)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sctx = stoneCanvas.getContext('2d')!;
  sctx.fillStyle = '#808080';
  sctx.fillRect(0, 0, 512, 512);
  const sRand = seededRand(101);
  for (let i = 0; i < 2400; i++) {
    const v = 96 + Math.floor(sRand() * 68);
    sctx.fillStyle = `rgb(${v},${v},${v})`;
    sctx.fillRect(sRand() * 512, sRand() * 512, 2 + sRand() * 6, 2 + sRand() * 6);
  }
  const plinthStoneBump = new THREE.CanvasTexture(stoneCanvas);
  plinthStoneBump.wrapS = THREE.RepeatWrapping;
  plinthStoneBump.wrapT = THREE.RepeatWrapping;
  plinthStoneBump.anisotropy = aniso;

  // 3. Woven fabric micro-relief bump (linear)
  const fabricCanvas = document.createElement('canvas');
  fabricCanvas.width = 256;
  fabricCanvas.height = 256;
  const fctx = fabricCanvas.getContext('2d')!;
  fctx.fillStyle = '#7c7c7c';
  fctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      fctx.fillStyle = alt ? '#969696' : '#636363';
      fctx.fillRect(x, y, 3, 2);
      fctx.fillStyle = alt ? '#6a6a6a' : '#8e8e8e';
      fctx.fillRect(x, y + 2, 2, 2);
    }
  }
  const fabricBump = new THREE.CanvasTexture(fabricCanvas);
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(6, 6);
  fabricBump.anisotropy = aniso;

  // 4. Brushed metal directional streaks (linear)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mctx = metalCanvas.getContext('2d')!;
  mctx.fillStyle = '#808080';
  mctx.fillRect(0, 0, 256, 256);
  const mRand = seededRand(202);
  for (let y = 0; y < 256; y++) {
    const v = 104 + Math.floor(mRand() * 48);
    mctx.fillStyle = `rgb(${v},${v},${v})`;
    mctx.fillRect(0, y, 256, 1);
  }
  const metalBrushBump = new THREE.CanvasTexture(metalCanvas);
  metalBrushBump.wrapS = THREE.RepeatWrapping;
  metalBrushBump.wrapT = THREE.RepeatWrapping;
  metalBrushBump.repeat.set(3, 3);
  metalBrushBump.anisotropy = aniso;

  // 5. Soft radial contact shadow disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext('2d')!;
  const shGrad = shctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  shGrad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  shGrad.addColorStop(0.8, 'rgba(0,0,0,0.08)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 6. Subtle concentric atelier floor grain
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const flctx = floorCanvas.getContext('2d')!;
  const flGrad = flctx.createRadialGradient(256, 256, 24, 256, 256, 256);
  flGrad.addColorStop(0, '#2a2f39');
  flGrad.addColorStop(0.65, '#1d2129');
  flGrad.addColorStop(1, '#161a21');
  flctx.fillStyle = flGrad;
  flctx.fillRect(0, 0, 512, 512);
  flctx.strokeStyle = 'rgba(208, 169, 98, 0.08)';
  flctx.lineWidth = 2;
  flctx.beginPath();
  flctx.arc(256, 256, 150, 0, Math.PI * 2);
  flctx.stroke();
  flctx.beginPath();
  flctx.arc(256, 256, 220, 0, Math.PI * 2);
  flctx.stroke();
  const floorGrain = new THREE.CanvasTexture(floorCanvas);
  floorGrain.colorSpace = THREE.SRGBColorSpace;
  floorGrain.anisotropy = aniso;

  return {
    plinthDialColor,
    plinthStoneBump,
    fabricBump,
    metalBrushBump,
    contactShadow,
    floorGrain,
    dispose: () => {
      plinthDialColor.dispose();
      plinthStoneBump.dispose();
      fabricBump.dispose();
      metalBrushBump.dispose();
      contactShadow.dispose();
      floorGrain.dispose();
    },
  };
}
