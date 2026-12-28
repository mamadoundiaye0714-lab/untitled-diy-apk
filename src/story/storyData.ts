import type { CameraPreset, CharacterId, LightingMode, PoseMode } from '../three/types';

export type StoryTrait = 'equilibre' | 'audace';

export interface StoryChoice {
  id: string;
  label: string;
  consequence: string;
  trait: StoryTrait;
  poseReaction: PoseMode;
  nextChapterId: string | null;
}

export interface StoryChapter {
  id: string;
  index: number;
  eraLabel: string;
  title: string;
  characterId: CharacterId;
  speaker: string;
  lighting: LightingMode;
  accentHex: string;
  cameraShot: 'storyHero' | 'storyClose' | 'storyDramatic' | 'storyWide';
  initialPose: PoseMode;
  paragraphs: string[];
  choices: [StoryChoice, StoryChoice];
}

export interface StoryEnding {
  id: string;
  title: string;
  subtitle: string;
  epilogue: string;
  characterId: CharacterId;
  lighting: LightingMode;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'solaire',
    index: 1,
    eraLabel: 'Ère Solaire',
    title: 'La Fracture Solaire',
    characterId: 'kael',
    speaker: 'Kael, Voyageur du Temps',
    lighting: 'atelier',
    accentHex: '#67c8e0',
    cameraShot: 'storyHero',
    initialPose: 'idle',
    paragraphs: [
      'Sous les voûtes du Cadran Solaire, une faille bleuâtre fend l’air immobile. Les aiguilles de laiton vibrent à contre-sens, menaçant d’effacer l’heure présente.',
      'La Chronolame s’éveille dans la paume de Kael. Un choix s’impose avant que la brèche ne gagne les piliers du sanctuaire.',
    ],
    choices: [
      {
        id: 'solaire-canaliser',
        label: 'Canaliser la Chronolame',
        consequence:
          'Kael fend l’arc lumineux d’un geste net : la fissure se referme dans un éclat d’or, éveillant l’énergie des autres âges.',
        trait: 'audace',
        poseReaction: 'action',
        nextChapterId: 'astrale',
      },
      {
        id: 'solaire-observer',
        label: 'Écouter l’écho du passé',
        consequence:
          'Kael retient sa lame et lit les ondes gravées dans la pierre. La faille s’apaise d’elle-même, révélant la route vers l’Ère Astrale.',
        trait: 'equilibre',
        poseReaction: 'walk',
        nextChapterId: 'astrale',
      },
    ],
  },
  {
    id: 'astrale',
    index: 2,
    eraLabel: 'Ère Astrale',
    title: 'L’Observatoire des Éons',
    characterId: 'lyra',
    speaker: 'Lyra, Gardienne des Éons',
    lighting: 'lune',
    accentHex: '#f4c978',
    cameraShot: 'storyClose',
    initialPose: 'idle',
    paragraphs: [
      'Dans le silence argenté de l’Observatoire, les anneaux de l’astrolabe flottent hors de leur orbite. Une comète d’ambre traverse la coupole sans projeter d’ombre.',
      'Lyra soutient la sphère céleste du bout des doigts. Chaque degré corrigé pourrait préserver un siècle ou briser le fil des mémoires.',
    ],
    choices: [
      {
        id: 'astrale-aligner',
        label: 'Réaligner l’Astrolabe',
        consequence:
          'Les cercles de bronze cliquent en harmonie parfaite. Un rayon d’azur relie les étoiles anciennes au chemin des Gardiens.',
        trait: 'equilibre',
        poseReaction: 'action',
        nextChapterId: 'forges',
      },
      {
        id: 'astrale-etoile',
        label: 'Suivre l’étoile errante',
        consequence:
          'Lyra laisse l’astre libre de tracer une orbite neuve, ouvrant une brèche audacieuse vers les forges brûlantes du sous-monde.',
        trait: 'audace',
        poseReaction: 'walk',
        nextChapterId: 'forges',
      },
    ],
  },
  {
    id: 'forges',
    index: 3,
    eraLabel: 'Ère des Forges',
    title: 'La Forge du Titan',
    characterId: 'torg',
    speaker: 'Torg, Colosse de Bronze',
    lighting: 'crepuscule',
    accentHex: '#e6843c',
    cameraShot: 'storyDramatic',
    initialPose: 'idle',
    paragraphs: [
      'Une pluie de braises lentes dérive entre les colonnes de basalte. Le sol tremble sous le poids du passé : l’enclume du temps menace de se fendre sous la chaleur.',
      'Torg lève sa hallebarde de bronze patiné. Sa force peut sceller le cœur de la forge — ou façonner un lien neuf entre les époques.',
    ],
    choices: [
      {
        id: 'forges-frapper',
        label: 'Frapper l’enclume sacrée',
        consequence:
          'Le choc résonne à travers les siècles. La lave se fige en veines d’or solide, redonnant son ancrage à l’horloge du monde.',
        trait: 'audace',
        poseReaction: 'action',
        nextChapterId: 'vents',
      },
      {
        id: 'forges-bouclier',
        label: 'Forger un sceau d’alliance',
        consequence:
          'Torg trempe le métal dans le souffle frais du sanctuaire. Le bronze garde une lueur douce qui protège les voyageurs égarés.',
        trait: 'equilibre',
        poseReaction: 'idle',
        nextChapterId: 'vents',
      },
    ],
  },
  {
    id: 'vents',
    index: 4,
    eraLabel: 'Ère des Vents',
    title: 'Les Vents de l’Aube',
    characterId: 'sora',
    speaker: 'Sora, Éclaireuse d’Aube',
    lighting: 'crepuscule',
    accentHex: '#76cc91',
    cameraShot: 'storyWide',
    initialPose: 'idle',
    paragraphs: [
      'Au sommet du cadran céleste, tous les fils convergent enfin. Les colonnes s’illuminent au rythme des quatre époques réunies autour du socle.',
      'Sora tend la corde de son arc recourbé vers l’horizon naissant. Un ultime geste décidera du visage de la nouvelle aube.',
    ],
    choices: [
      {
        id: 'vents-fleche',
        label: 'Tirer la flèche d’horizon',
        consequence:
          'Le trait lumineux déchire le crépuscule : une ère libre et indomptée s’élance au-delà des anciennes frontières du temps.',
        trait: 'audace',
        poseReaction: 'action',
        nextChapterId: null,
      },
      {
        id: 'vents-gardiens',
        label: 'Rassembler les quatre Gardiens',
        consequence:
          'Sora abaisse son arc et appelle Kael, Lyra et Torg. Ensemble, leurs reliques scellent un cycle d’équilibre durable.',
        trait: 'equilibre',
        poseReaction: 'walk',
        nextChapterId: null,
      },
    ],
  },
];

export interface RecordedChoice {
  chapterId: string;
  chapterTitle: string;
  choiceId: string;
  label: string;
  trait: StoryTrait;
}

export function resolveStoryEnding(history: RecordedChoice[]): StoryEnding {
  let audaceCount = 0;
  let equilibreCount = 0;
  for (const item of history) {
    if (item.trait === 'audace') audaceCount++;
    else equilibreCount++;
  }

  if (audaceCount >= 3) {
    return {
      id: 'fin-audace',
      title: 'Bâtisseurs d’Aurore',
      subtitle: 'Voie de l’Audace',
      epilogue:
        'Plutôt que de réparer l’ancien cadran, les Gardiens ont osé en réinventer la course. Des âges neufs s’éveillent sous une lumière libre et conquérante.',
      characterId: 'kael',
      lighting: 'crepuscule',
    };
  }

  if (equilibreCount >= 3) {
    return {
      id: 'fin-equilibre',
      title: 'Gardiens de l’Équilibre',
      subtitle: 'Voie de l’Harmonie',
      epilogue:
        'Guidés par la patience et l’écoute des époques, les quatre héros ont rétabli la cadence parfaite des astres. Chaque siècle respire à l’unisson.',
      characterId: 'lyra',
      lighting: 'lune',
    };
  }

  return {
    id: 'fin-convergence',
    title: 'Éclaireurs de la Convergence',
    subtitle: 'Voie Partagée',
    epilogue:
      'Mêlant courage et sagesse à chaque carrefour, les voyageurs ont forgé un sanctuaire vivant où le passé éclaire l’avenir sans l’enchaîner.',
    characterId: 'sora',
    lighting: 'atelier',
  };
}

export function getChapterCameraPreset(shot: StoryChapter['cameraShot']): CameraPreset {
  if (shot === 'storyClose') return 'buste';
  if (shot === 'storyDramatic') return 'profil';
  if (shot === 'storyWide') return 'hero';
  return 'hero';
}

export function getChapterById(id: string): StoryChapter | undefined {
  return STORY_CHAPTERS.find((c) => c.id === id);
}
