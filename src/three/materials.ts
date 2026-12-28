import * as THREE from 'three';
import type { CharacterSpec, FinishMode } from './types';
import type { ProceduralTexturePack } from './textures';

export interface CharacterMaterialSet {
  skin: THREE.Material;
  hair: THREE.Material;
  primary: THREE.Material;
  secondary: THREE.Material;
  cloth: THREE.Material;
  metal: THREE.Material;
  steel: THREE.Material;
  leather: THREE.Material;
  accent: THREE.Material;
  eyeSclera: THREE.Material;
  eyeIris: THREE.Material;
  eyePupil: THREE.Material;
  lip: THREE.Material;
  dispose: () => void;
}

export function createCharacterMaterials(
  spec: CharacterSpec,
  finish: FinishMode,
  textures: ProceduralTexturePack
): CharacterMaterialSet {
  const { palette } = spec;

  if (finish === 'argile') {
    const clayLight = new THREE.MeshStandardMaterial({
      color: 0xd0beb0,
      roughness: 0.78,
      metalness: 0.02,
      bumpMap: textures.plinthStoneBump,
      bumpScale: 0.0025,
    });
    const clayMid = new THREE.MeshStandardMaterial({
      color: 0xb69c8b,
      roughness: 0.84,
      metalness: 0.02,
      bumpMap: textures.plinthStoneBump,
      bumpScale: 0.003,
    });
    const clayDark = new THREE.MeshStandardMaterial({
      color: 0x8f7465,
      roughness: 0.86,
      metalness: 0.03,
      bumpMap: textures.plinthStoneBump,
      bumpScale: 0.0035,
    });
    const clayCloth = clayMid.clone();
    clayCloth.side = THREE.DoubleSide;
    const clayAccent = new THREE.MeshStandardMaterial({
      color: 0xdccbc0,
      roughness: 0.56,
      metalness: 0.08,
    });

    const list = [clayLight, clayMid, clayDark, clayCloth, clayAccent];
    return {
      skin: clayLight,
      hair: clayDark,
      primary: clayMid,
      secondary: clayDark,
      cloth: clayCloth,
      metal: clayAccent,
      steel: clayLight,
      leather: clayDark,
      accent: clayAccent,
      eyeSclera: clayLight,
      eyeIris: clayDark,
      eyePupil: clayDark,
      lip: clayMid,
      dispose: () => list.forEach((m) => m.dispose()),
    };
  }

  if (finish === 'bronze') {
    const bronzeBright = new THREE.MeshPhysicalMaterial({
      color: 0xc29359,
      metalness: 0.9,
      roughness: 0.24,
      anisotropy: 0.65,
      bumpMap: textures.metalBrushBump,
      bumpScale: 0.002,
    });
    const bronzeMid = new THREE.MeshPhysicalMaterial({
      color: 0x8d673e,
      metalness: 0.86,
      roughness: 0.34,
      anisotropy: 0.45,
      bumpMap: textures.metalBrushBump,
      bumpScale: 0.003,
    });
    const bronzePatina = new THREE.MeshStandardMaterial({
      color: 0x456058,
      metalness: 0.62,
      roughness: 0.54,
      bumpMap: textures.plinthStoneBump,
      bumpScale: 0.004,
    });
    const bronzeCloth = bronzePatina.clone();
    bronzeCloth.side = THREE.DoubleSide;
    const bronzeHighlight = new THREE.MeshPhysicalMaterial({
      color: 0xe3bd7e,
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.3,
    });

    const list = [bronzeBright, bronzeMid, bronzePatina, bronzeCloth, bronzeHighlight];
    return {
      skin: bronzeBright,
      hair: bronzeMid,
      primary: bronzeMid,
      secondary: bronzePatina,
      cloth: bronzeCloth,
      metal: bronzeHighlight,
      steel: bronzeBright,
      leather: bronzeMid,
      accent: bronzeHighlight,
      eyeSclera: bronzeBright,
      eyeIris: bronzePatina,
      eyePupil: bronzePatina,
      lip: bronzeBright,
      dispose: () => list.forEach((m) => m.dispose()),
    };
  }

  // Default: 'peint' — rich stylized PBR atelier painting
  const skin = new THREE.MeshPhysicalMaterial({
    color: palette.skin,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.22,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffb894),
  });

  const lipColor = new THREE.Color(palette.skin).lerp(new THREE.Color(0x884240), 0.48);
  const lip = new THREE.MeshStandardMaterial({
    color: lipColor,
    roughness: 0.46,
    metalness: 0.0,
  });

  const hair = new THREE.MeshPhysicalMaterial({
    color: palette.hair,
    roughness: 0.44,
    metalness: 0.06,
    sheen: 0.48,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color(palette.hair).offsetHSL(0, 0, 0.22),
  });

  const primary = new THREE.MeshStandardMaterial({
    color: palette.primary,
    roughness: 0.74,
    metalness: 0.12,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
  });

  const secondary = new THREE.MeshStandardMaterial({
    color: palette.secondary,
    roughness: 0.62,
    metalness: 0.22,
    bumpMap: textures.fabricBump,
    bumpScale: 0.003,
  });

  const cloth = new THREE.MeshPhysicalMaterial({
    color: palette.cloth,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(palette.cloth).offsetHSL(0, 0, 0.2),
    bumpMap: textures.fabricBump,
    bumpScale: 0.007,
    side: THREE.DoubleSide,
  });

  const metal = new THREE.MeshPhysicalMaterial({
    color: palette.metal,
    metalness: 0.92,
    roughness: 0.24,
    anisotropy: 0.75,
    bumpMap: textures.metalBrushBump,
    bumpScale: 0.0028,
  });

  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd8e6,
    metalness: 0.95,
    roughness: 0.15,
    anisotropy: 0.85,
    bumpMap: textures.metalBrushBump,
    bumpScale: 0.002,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: palette.leather,
    roughness: 0.54,
    metalness: 0.06,
    bumpMap: textures.plinthStoneBump,
    bumpScale: 0.005,
  });

  const accent = new THREE.MeshPhysicalMaterial({
    color: palette.accent,
    emissive: new THREE.Color(palette.accent),
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const eyeSclera = new THREE.MeshPhysicalMaterial({
    color: 0xf0ede6,
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const eyeIris = new THREE.MeshPhysicalMaterial({
    color: palette.eye,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const eyePupil = new THREE.MeshStandardMaterial({
    color: 0x0b0d11,
    roughness: 0.05,
    metalness: 0.0,
  });

  const list = [
    skin,
    lip,
    hair,
    primary,
    secondary,
    cloth,
    metal,
    steel,
    leather,
    accent,
    eyeSclera,
    eyeIris,
    eyePupil,
  ];

  return {
    skin,
    hair,
    primary,
    secondary,
    cloth,
    metal,
    steel,
    leather,
    accent,
    eyeSclera,
    eyeIris,
    eyePupil,
    lip,
    dispose: () => list.forEach((m) => m.dispose()),
  };
}
