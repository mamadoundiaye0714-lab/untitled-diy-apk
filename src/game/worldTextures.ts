import * as THREE from 'three';

export interface WorldTexturePack {
  asphaltColor: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  buildingGlassDay: THREE.CanvasTexture;
  buildingGlassEmissive: THREE.CanvasTexture;
  neonTowerEmissive: THREE.CanvasTexture;
  stoneCobbleColor: THREE.CanvasTexture;
  stoneCobbleBump: THREE.CanvasTexture;
  grassSoilColor: THREE.CanvasTexture;
  sandDuneColor: THREE.CanvasTexture;
  snowIceColor: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  storefrontColor: THREE.CanvasTexture;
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

function setupTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, aniso));
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorldTextures(maxAnisotropy: number): WorldTexturePack {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Asphalt road with dashed center lane & micro grain
  const asphaltC = document.createElement('canvas');
  asphaltC.width = 512;
  asphaltC.height = 512;
  const actx = asphaltC.getContext('2d')!;
  actx.fillStyle = '#333840';
  actx.fillRect(0, 0, 512, 512);
  const aRand = seededRand(11);
  for (let i = 0; i < 6000; i++) {
    const v = 38 + Math.floor(aRand() * 34);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    actx.fillRect(aRand() * 512, aRand() * 512, 2, 2);
  }
  // Subtle lane wear streaks
  actx.fillStyle = 'rgba(18,22,28,0.22)';
  actx.fillRect(92, 0, 68, 512);
  actx.fillRect(352, 0, 68, 512);
  // Crisp dashed center divider
  actx.fillStyle = '#d9dee6';
  for (let y = 16; y < 512; y += 96) {
    actx.fillRect(250, y, 12, 54);
  }
  // Edge curb stripes
  actx.fillStyle = '#b9c0c9';
  actx.fillRect(14, 0, 6, 512);
  actx.fillRect(492, 0, 6, 512);
  const asphaltColor = setupTex(asphaltC, true, aniso, 1, 8);

  const asphaltB = document.createElement('canvas');
  asphaltB.width = 256;
  asphaltB.height = 256;
  const abctx = asphaltB.getContext('2d')!;
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  const abRand = seededRand(19);
  for (let i = 0; i < 4000; i++) {
    const v = 90 + Math.floor(abRand() * 80);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(abRand() * 256, abRand() * 256, 2, 2);
  }
  const asphaltBump = setupTex(asphaltB, false, aniso, 2, 16);

  // 2. Building window grid (Day albedo + Night emissive)
  const bDay = document.createElement('canvas');
  bDay.width = 512;
  bDay.height = 512;
  const bdctx = bDay.getContext('2d')!;
  bdctx.fillStyle = '#535b66';
  bdctx.fillRect(0, 0, 512, 512);

  const bEm = document.createElement('canvas');
  bEm.width = 512;
  bEm.height = 512;
  const bectx = bEm.getContext('2d')!;
  bectx.fillStyle = '#000000';
  bectx.fillRect(0, 0, 512, 512);

  const bRand = seededRand(77);
  for (let row = 0; row < 12; row++) {
    const wy = 14 + row * 41;
    // Horizontal concrete spandrel band
    bdctx.fillStyle = '#3d444e';
    bdctx.fillRect(0, wy - 8, 512, 6);
    for (let col = 0; col < 8; col++) {
      const wx = 12 + col * 62;
      const lit = bRand() > 0.42;
      const warm = bRand() > 0.35;
      bdctx.fillStyle = bRand() > 0.5 ? '#263a4d' : '#1d2c3c';
      bdctx.fillRect(wx, wy, 44, 28);
      // Sky highlight across glass top
      bdctx.fillStyle = 'rgba(165, 208, 240, 0.25)';
      bdctx.fillRect(wx + 2, wy + 2, 40, 9);
      if (lit) {
        bectx.fillStyle = warm ? '#ffda9e' : '#9ee5ff';
        bectx.fillRect(wx + 2, wy + 2, 40, 24);
      }
    }
  }
  const buildingGlassDay = setupTex(bDay, true, aniso, 1, 1);
  const buildingGlassEmissive = setupTex(bEm, true, aniso, 1, 1);

  // 3. Future neon glass tower emissive
  const nEm = document.createElement('canvas');
  nEm.width = 512;
  nEm.height = 512;
  const nectx = nEm.getContext('2d')!;
  nectx.fillStyle = '#020612';
  nectx.fillRect(0, 0, 512, 512);
  const nRand = seededRand(131);
  for (let row = 0; row < 20; row++) {
    const y = 10 + row * 25;
    if (row % 5 === 0) {
      nectx.fillStyle = row % 10 === 0 ? '#22d3ee' : '#a78bfa';
      nectx.fillRect(0, y, 512, 4);
    }
    for (let col = 0; col < 10; col++) {
      if (nRand() > 0.52) {
        nectx.fillStyle = nRand() > 0.2 ? '#38bdf8' : '#f472b6';
        nectx.fillRect(10 + col * 50, y + 6, 32, 10);
      }
    }
  }
  const neonTowerEmissive = setupTex(nEm, true, aniso, 1, 1);

  // 4. Storefront warm window signage (Present city ground floor)
  const sf = document.createElement('canvas');
  sf.width = 512;
  sf.height = 128;
  const sfctx = sf.getContext('2d')!;
  sfctx.fillStyle = '#252a34';
  sfctx.fillRect(0, 0, 512, 128);
  const colors = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981'];
  for (let i = 0; i < 4; i++) {
    const x = 14 + i * 124;
    sfctx.fillStyle = '#ffe6b8';
    sfctx.fillRect(x, 36, 96, 82);
    // Interior shelf silhouettes
    sfctx.fillStyle = 'rgba(70, 52, 34, 0.35)';
    sfctx.fillRect(x + 8, 76, 80, 42);
    sfctx.fillStyle = colors[i];
    sfctx.fillRect(x - 2, 12, 100, 20);
    sfctx.fillStyle = '#0f172a';
    sfctx.font = 'bold 12px sans-serif';
    sfctx.textAlign = 'center';
    const labels = ['CAFÉ', 'LIBRAIRIE', 'HORLOGE', 'GALERIE'];
    sfctx.fillText(labels[i], x + 48, 26);
  }
  const storefrontColor = setupTex(sf, true, aniso, 1, 1);

  // 5. Cobblestone / carved stone
  const cobC = document.createElement('canvas');
  cobC.width = 512;
  cobC.height = 512;
  const cctx = cobC.getContext('2d')!;
  cctx.fillStyle = '#5c5850';
  cctx.fillRect(0, 0, 512, 512);
  const cB = document.createElement('canvas');
  cB.width = 512;
  cB.height = 512;
  const cbctx = cB.getContext('2d')!;
  cbctx.fillStyle = '#383838';
  cbctx.fillRect(0, 0, 512, 512);
  const cRand = seededRand(53);
  for (let y = 0; y < 16; y++) {
    const offset = y % 2 === 0 ? 0 : 16;
    for (let x = -1; x < 17; x++) {
      const shade = 112 + Math.floor(cRand() * 38);
      cctx.fillStyle = `rgb(${shade},${shade - 4},${shade - 10})`;
      cctx.fillRect(x * 32 + offset + 2, y * 32 + 2, 28, 28);
      const bv = 160 + Math.floor(cRand() * 65);
      cbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cbctx.fillRect(x * 32 + offset + 2, y * 32 + 2, 28, 28);
    }
  }
  const stoneCobbleColor = setupTex(cobC, true, aniso, 8, 8);
  const stoneCobbleBump = setupTex(cB, false, aniso, 8, 8);

  // 6. Jungle / grass soil (fine organic detail so ground never looks blocky)
  const grC = document.createElement('canvas');
  grC.width = 512;
  grC.height = 512;
  const gctx = grC.getContext('2d')!;
  gctx.fillStyle = '#384f2c';
  gctx.fillRect(0, 0, 512, 512);
  const gRand = seededRand(89);
  for (let i = 0; i < 420; i++) {
    const rad = 18 + gRand() * 44;
    gctx.fillStyle = gRand() > 0.5 ? 'rgba(66, 98, 44, 0.22)' : 'rgba(34, 48, 25, 0.22)';
    gctx.beginPath();
    gctx.arc(gRand() * 512, gRand() * 512, rad, 0, Math.PI * 2);
    gctx.fill();
  }
  for (let i = 0; i < 11000; i++) {
    const green = 74 + Math.floor(gRand() * 46);
    gctx.fillStyle = `rgb(${44 + Math.floor(gRand() * 20)},${green},${32 + Math.floor(gRand() * 18)})`;
    gctx.fillRect(gRand() * 512, gRand() * 512, 2, 2 + gRand() * 2);
  }
  const grassSoilColor = setupTex(grC, true, aniso, 20, 20);

  // 7. Desert sand ripples (Aurelia-IV)
  const sdC = document.createElement('canvas');
  sdC.width = 512;
  sdC.height = 512;
  const sctx = sdC.getContext('2d')!;
  sctx.fillStyle = '#b9643c';
  sctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 8) {
    const shade = Math.sin((y / 512) * Math.PI * 16) * 14;
    sctx.fillStyle = `rgb(${Math.round(182 + shade)},${Math.round(100 + shade * 0.6)},${Math.round(58 + shade * 0.4)})`;
    sctx.fillRect(0, y, 512, 8);
  }
  const sandDuneColor = setupTex(sdC, true, aniso, 8, 8);

  // 8. Snow / glacial ice (Cryos-9)
  const snC = document.createElement('canvas');
  snC.width = 512;
  snC.height = 512;
  const snctx = snC.getContext('2d')!;
  snctx.fillStyle = '#c5dfef';
  snctx.fillRect(0, 0, 512, 512);
  const snRand = seededRand(149);
  for (let i = 0; i < 4000; i++) {
    const v = 180 + Math.floor(snRand() * 55);
    snctx.fillStyle = `rgba(${v},${v + 12},255,0.28)`;
    snctx.fillRect(snRand() * 512, snRand() * 512, 4 + snRand() * 12, 2 + snRand() * 4);
  }
  const snowIceColor = setupTex(snC, true, aniso, 8, 8);

  // 9. Tileable water ripple bump map
  const wB = document.createElement('canvas');
  wB.width = 256;
  wB.height = 256;
  const wctx = wB.getContext('2d')!;
  const img = wctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const nx = (x / 256) * Math.PI * 2;
      const ny = (y / 256) * Math.PI * 2;
      const h =
        Math.sin(nx * 4 + ny * 2) * 0.45 +
        Math.cos(nx * 2 - ny * 5) * 0.35 +
        Math.sin(nx * 7 + ny * 6) * 0.2;
      const val = Math.round(128 + h * 75);
      const idx = (y * 256 + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  wctx.putImageData(img, 0, 0);
  const waterBump = setupTex(wB, false, aniso, 6, 6);

  // 10. Soft radial contact shadow disc
  const shC = document.createElement('canvas');
  shC.width = 128;
  shC.height = 128;
  const shctx = shC.getContext('2d')!;
  const gr = shctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,0.62)');
  gr.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = gr;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);

  return {
    asphaltColor,
    asphaltBump,
    buildingGlassDay,
    buildingGlassEmissive,
    neonTowerEmissive,
    stoneCobbleColor,
    stoneCobbleBump,
    grassSoilColor,
    sandDuneColor,
    snowIceColor,
    waterBump,
    contactShadow,
    storefrontColor,
    dispose: () => {
      asphaltColor.dispose();
      asphaltBump.dispose();
      buildingGlassDay.dispose();
      buildingGlassEmissive.dispose();
      neonTowerEmissive.dispose();
      stoneCobbleColor.dispose();
      stoneCobbleBump.dispose();
      grassSoilColor.dispose();
      sandDuneColor.dispose();
      snowIceColor.dispose();
      waterBump.dispose();
      contactShadow.dispose();
      storefrontColor.dispose();
    },
  };
}
