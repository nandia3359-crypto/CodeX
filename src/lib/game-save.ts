import { CodexCodeError, compileSkill, type SkillProgram } from "./codex-runtime";
import { normalizeHeroCustomization, type HeroCustomization } from "./hero-customization";

export type HeroProgress = {
  name: string;
  level: number;
  xp: number;
  hp: number;
  mana: number;
  attack: number;
  defense: number;
  speed: number;
  wins: number;
  losses: number;
};

export type SavedSkill = {
  id: string;
  name: string;
  source: string;
  updatedAt: number;
  compileError?: string;
  summary: Pick<SkillProgram, "manaCost" | "cooldown" | "damage" | "healing" | "shield" | "range" | "effects">;
};

export type LearningProgress = {
  masteryXp: number;
  completedLessons: number[];
  firstLessonStep: number;
  typedCode: string;
  typingCorrect: number;
  typingAttempts: number;
  language: "mn" | "en";
};

export type GameSave = {
  version: 1;
  profileName: string;
  selectedHeroId: string;
  selectedCharacterId: string;
  playingAsWitch: boolean;
  heroes: Record<string, HeroProgress>;
  heroImages: Record<string, { src: string; name: string }>;
  heroCustomizations: Record<string, HeroCustomization>;
  heroPresets: Record<string, HeroCustomization>;
  code: string;
  savedSkills: SavedSkill[];
  movementCode: string;
  aiCode: string;
  battleHistory: string[];
  completedQuests: number[];
  learning: LearningProgress;
  xp: number;
};

export const initialSkillCode = `skill("Silver Flame");

move("forward", 2);
attack(40);
burn(2);`;

export const initialMovementCode = `move("forward", 2);
jump();
dodge();`;

export const initialAICode = `ifHPBelow(30) {
  heal(20);
}
ifEnemyAttacks() {
  dodge();
}
move("forward", 2);
ifEnemyNear("attack") {
  attack(30);
}`;

const previousStarterAICode = `ifHPBelow(30) {
  heal(20);
}
ifEnemyNear("attack") {
  attack(30);
}`;

export const initialLearningProgress: LearningProgress = {
  masteryXp: 0,
  completedLessons: [],
  firstLessonStep: 0,
  typedCode: "",
  typingCorrect: 0,
  typingAttempts: 0,
  language: "mn",
};

export function createInitialSave(): GameSave {
  return {
    version: 1,
    profileName: "",
    selectedHeroId: "assassin",
    selectedCharacterId: "nyra",
    playingAsWitch: false,
    heroes: {},
    heroImages: {},
    heroCustomizations: {},
    heroPresets: {},
    code: initialSkillCode,
    savedSkills: [],
    movementCode: initialMovementCode,
    aiCode: initialAICode,
    battleHistory: [],
    completedQuests: [],
    learning: initialLearningProgress,
    xp: 0,
  };
}

export function normalizeGameSave(stored: GameSave): GameSave {
  const save = { ...createInitialSave(), ...stored };
  const learning = stored.learning ?? initialLearningProgress;
  save.learning = {
    ...initialLearningProgress,
    ...learning,
    completedLessons: Array.isArray(learning.completedLessons) ? learning.completedLessons : [],
    firstLessonStep: Math.max(0, Math.min(3, Number(learning.firstLessonStep) || 0)),
    typedCode: typeof learning.typedCode === "string" ? learning.typedCode.slice(0, 100) : "",
    language: learning.language === "en" ? "en" : "mn",
  };
  save.heroCustomizations = Object.fromEntries(
    Object.entries(stored.heroCustomizations ?? {}).map(([heroId, customization]) => [heroId, normalizeHeroCustomization(customization)]),
  );
  save.heroPresets = Object.fromEntries(
    Object.entries(stored.heroPresets ?? {}).map(([name, customization]) => [name, normalizeHeroCustomization(customization)]),
  );
  if (stored.aiCode === previousStarterAICode) save.aiCode = initialAICode;
  save.savedSkills = save.savedSkills.map((skill) => {
    try {
      const program = compileSkill(skill.source);
      return {
        ...skill,
        name: program.name,
        compileError: undefined,
        summary: {
          manaCost: program.manaCost,
          cooldown: program.cooldown,
          damage: program.damage,
          healing: program.healing,
          shield: program.shield,
          range: program.range,
          effects: program.effects,
        },
      };
    } catch (error) {
      if (!(error instanceof CodexCodeError)) throw error;
      return { ...skill, compileError: error.message };
    }
  });
  return save;
}

const DATABASE = "codex-game";
const STORE = "save";
const KEY = "player";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("This browser does not support local game saves."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the local game save."));
  });
}

export async function loadGameSave(): Promise<GameSave | null> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
    request.onsuccess = () => {
      database.close();
      resolve((request.result as GameSave | undefined) ?? null);
    };
    request.onerror = () => {
      database.close();
      reject(request.error ?? new Error("Could not read the local game save."));
    };
  });
}

export async function persistGameSave(save: GameSave): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put(save, KEY);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error ?? new Error("Could not write the local game save."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error ?? new Error("The local game save was not written."));
    };
  });
}
