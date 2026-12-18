"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { compileSkill, CodexCodeError, executeSkill, type RuntimeState, type SkillProgram } from "@/lib/codex-runtime";
import { type GameSave, type HeroProgress, type SavedSkill, initialMovementCode, initialSkillCode } from "@/lib/game-save";
import { HeroImageEditor } from "./hero-image-editor";
import { BeginnerLearning } from "./beginner-learning";
import { initialHeroCustomization, normalizeHeroCustomization } from "@/lib/hero-customization";

export type StudioPanel = "learn" | "hero" | "code" | "movement" | "ai" | "skills" | "quests" | "battle";
type Panel = StudioPanel;
type Hero = { id: string; name: string; title: string; speed: number; damage: number; physical: number; stamina: number; magic: number; agility: number };

const navigation: { id: Panel; label: string; icon: string }[] = [
  { id: "learn", label: "LEARN TO CODE", icon: "⌨" },
  { id: "hero", label: "HERO LAB", icon: "♙" },
  { id: "code", label: "CODE LAB", icon: "</>" },
  { id: "movement", label: "MOVEMENT", icon: "↗" },
  { id: "ai", label: "HERO AI", icon: "⌘" },
  { id: "skills", label: "SKILL LIBRARY", icon: "✦" },
  { id: "quests", label: "CODING QUESTS", icon: "◇" },
  { id: "battle", label: "BATTLE ARENA", icon: "⚔" },
];

const quests = [
  { level: 1, title: "First strike", prompt: "Write an attack command to deal damage.", command: "attack" },
  { level: 2, title: "Close the distance", prompt: "Move forward before attacking.", command: "move" },
  { level: 3, title: "A safer strategy", prompt: "Add an ifHPBelow condition to protect your hero.", command: "ifHPBelow" },
  { level: 4, title: "Restore your strength", prompt: "Use heal inside a health condition.", command: "heal" },
  { level: 5, title: "Agile fighter", prompt: "Program a jump or dodge action.", command: "dodge" },
  { level: 6, title: "Elemental spell", prompt: "Apply burn or freeze to a nearby enemy.", command: "burn" },
  { level: 7, title: "Read the battlefield", prompt: "React to an enemy with a condition.", command: "ifEnemyNear" },
  { level: 8, title: "Finishing sequence", prompt: "Chain movement with a heavy attack.", command: "heavyAttack" },
];

const freshBattle = (hero: HeroProgress, enemyDefense: number): RuntimeState => ({
  hp: hero.hp,
  maxHp: hero.hp,
  mana: hero.mana,
  maxMana: hero.mana,
  shield: 0,
  enemyHp: 150,
  enemyDefense,
  enemyNear: false,
  enemyAttacking: false,
  position: 3,
  lane: 0,
});

function evolveHero(hero: HeroProgress, xp: number, patch: Partial<HeroProgress> = {}): HeroProgress {
  const level = Math.floor(xp / 100) + 1;
  const levelsGained = Math.max(0, level - hero.level);
  return {
    ...hero,
    ...patch,
    xp,
    level,
    hp: hero.hp + levelsGained * 6,
    mana: hero.mana + levelsGained * 4,
    attack: hero.attack + levelsGained * 2,
    defense: hero.defense + levelsGained,
  };
}

const languageTokens = new Set([
  "skill", "attack", "heavyAttack", "heal", "shield", "move", "jump", "dodge",
  "burn", "freeze", "restoreMana", "defend", "ifHPBelow", "ifManaLow", "ifEnemyNear", "ifEnemyAttacks",
  "repeat", "let", "const",
]);

function CodexCodeEditor({ value, label, onChange, minHeight = 330 }: { value: string; label: string; onChange: (value: string) => void; minHeight?: number }) {
  const highlightRef = useRef<HTMLPreElement>(null);
  const parts = value.split(/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:skill|attack|heavyAttack|heal|shield|move|jump|dodge|burn|freeze|restoreMana|defend|ifHPBelow|ifManaLow|ifEnemyNear|ifEnemyAttacks|repeat|let|const)\b|\b\d+(?:\.\d+)?\b|[{}();,=])/g);
  return <div className="studio-source" style={{ minHeight }}>
    <div aria-hidden="true">{value.split("\n").map((_, index) => <span key={index}>{index + 1}</span>)}</div>
    <pre ref={highlightRef} className="studio-highlight" aria-hidden="true" style={{ minHeight }}><code>{parts.map((part, index) => {
      const className = part.startsWith("//") ? "comment" : /^["']/.test(part) ? "string" : /^\d/.test(part) ? "number" : languageTokens.has(part) ? "command" : /^[{}();,]$/.test(part) ? "symbol" : "";
      return className ? <span className={className} key={`${index}-${part}`}>{part}</span> : part;
    })}</code></pre>
    <textarea className="studio-code-input" value={value} onChange={(event) => onChange(event.target.value)} onScroll={(event) => {
      if (highlightRef.current) {
        highlightRef.current.scrollTop = event.currentTarget.scrollTop;
        highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
      }
    }} spellCheck={false} aria-label={label} style={{ minHeight }} />
  </div>;
}

export function CodexStudio({
  initialPanel,
  save,
  selectedHero,
  playerIsWitch,
  heroImage,
  opponentImage,
  fallbackArt,
  witchFallbackArt,
  heroImageError,
  onSaveChange,
  onHeroImageUpload,
  onUseReferenceImage,
  onClearHeroImage,
  onClose,
  saveError = "",
}: {
  initialPanel: Panel;
  save: GameSave;
  selectedHero: Hero;
  playerIsWitch: boolean;
  heroImage?: { src: string; name: string };
  opponentImage?: { src: string; name: string };
  fallbackArt: ReactNode;
  witchFallbackArt: ReactNode;
  heroImageError: string;
  onSaveChange: (save: GameSave) => void;
  onHeroImageUpload: (file: File) => void;
  onUseReferenceImage: () => void;
  onClearHeroImage: () => void;
  onClose: () => void;
  saveError?: string;
}) {
  const [panel, setPanel] = useState<Panel>(initialPanel);
  const [code, setCode] = useState(save.code || initialSkillCode);
  const [movementCode, setMovementCode] = useState(save.movementCode || initialMovementCode);
  const [aiCode, setAiCode] = useState(save.aiCode);
  const [sourceError, setSourceError] = useState("");
  const [compiled, setCompiled] = useState<SkillProgram | null>(null);
  const [executionLog, setExecutionLog] = useState<string[]>([]);
  const [battle, setBattle] = useState<RuntimeState | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [battleTurn, setBattleTurn] = useState(1);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [combatMode, setCombatMode] = useState<"manual" | "code" | "ai">("code");
  const [previewOffset, setPreviewOffset] = useState({ x: 0, y: 0 });
  const [animation, setAnimation] = useState("idle");
  const [questMessage, setQuestMessage] = useState("");

  const activeHero: Hero = playerIsWitch ? {
    id: "ashen-witch",
    name: "ASHEN WITCH",
    title: "Sovereign of ash",
    speed: 98,
    damage: 96,
    physical: 90,
    stamina: 96,
    magic: 100,
    agility: 88,
  } : selectedHero;
  const playerFallbackArt = playerIsWitch ? witchFallbackArt : fallbackArt;
  const playerImageName = heroImage?.name ?? (playerIsWitch ? "The Ashen Witch" : selectedHero.name);
  const rivalFallbackArt = playerIsWitch ? fallbackArt : witchFallbackArt;
  const enemyName = playerIsWitch ? `${selectedHero.name} · CHAMPION` : "ASHEN WITCH · CHALLENGER";
  const enemyDefense = playerIsWitch ? Math.round(selectedHero.physical * 0.45) : 26;
  const enemyDamage = playerIsWitch ? selectedHero.damage : 96;
  const heroCustomizations = save.heroCustomizations ?? {};
  const heroPresets = save.heroPresets ?? {};
  const savedHeroImages = save.heroImages ?? {};
  const heroCustomization = normalizeHeroCustomization(heroCustomizations[activeHero.id] ?? initialHeroCustomization);
  const heroVisualSrc = heroCustomization.cutoutSrc ?? heroImage?.src;
  const heroFilter = `brightness(${heroCustomization.characterBrightness}%) hue-rotate(${heroCustomization.hue}deg) saturate(${heroCustomization.saturation}%)${heroCustomization.effect === "glow" ? " drop-shadow(0 0 12px rgba(153,202,242,.85))" : heroCustomization.effect === "aura" ? " drop-shadow(0 0 14px rgba(202,158,255,.82))" : heroCustomization.effect === "outline" ? " drop-shadow(0 0 2px #e6d7ac)" : ""}`;
  const opponentCustomization = normalizeHeroCustomization(heroCustomizations[selectedHero.id] ?? initialHeroCustomization);
  const opponentVisualSrc = opponentCustomization.cutoutSrc ?? opponentImage?.src;
  const witchCustomization = normalizeHeroCustomization(heroCustomizations["ashen-witch"] ?? initialHeroCustomization);
  const witchImage = savedHeroImages["ashen-witch"] ?? { src: "/witch-queen.png", name: "The Ashen Witch" };
  const witchVisualSrc = witchCustomization.cutoutSrc ?? witchImage.src;
  const hero = save.heroes[activeHero.id] ?? {
    name: save.profileName.trim() || activeHero.name,
    level: 1,
    xp: 0,
    hp: Math.max(100, Math.round(activeHero.stamina * 1.4)),
    mana: Math.max(60, Math.round(activeHero.magic)),
    attack: activeHero.damage,
    defense: Math.round(activeHero.physical * 0.45),
    speed: activeHero.speed,
    wins: 0,
    losses: 0,
  };

  const updateHero = (patch: Partial<HeroProgress>) => {
    onSaveChange({ ...save, heroes: { ...save.heroes, [activeHero.id]: { ...hero, ...patch } } });
  };

  const updateCode = (value: string) => {
    setCode(value);
    onSaveChange({ ...save, code: value });
    setSourceError("");
  };

  const compile = (source = code) => {
    try {
      const program = compileSkill(source);
      setCompiled(program);
      setSourceError("");
      setExecutionLog(["Compile successful.", `${program.actions.length} approved action${program.actions.length === 1 ? "" : "s"} · ${program.manaCost} mana · ${program.damage} base damage`]);
      return program;
    } catch (error) {
      const message = error instanceof CodexCodeError ? error.message : "The skill could not be compiled.";
      setSourceError(message);
      setCompiled(null);
      setExecutionLog([]);
      return null;
    }
  };

  const saveSkill = () => {
    const program = compile();
    if (!program) return;
    const record: SavedSkill = {
      id: `${Date.now()}-${program.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name: program.name,
      source: code,
      updatedAt: Date.now(),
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
    const existing = save.savedSkills.filter((skill) => skill.name.toLowerCase() !== record.name.toLowerCase());
    onSaveChange({ ...save, code, savedSkills: [record, ...existing] });
    setExecutionLog((lines) => [...lines, `Saved “${program.name}” to your Skill Library.`]);
  };

  const compileMovement = () => {
    const program = compileSkill(movementCode);
    const movementOnly = program.actions.every((action) => ["move", "jump", "dodge"].includes(action.kind));
    if (!movementOnly) {
      setSourceError("Movement scripts can only use move(), jump(), and dodge().");
      return;
    }
    let x = 0;
    let y = 0;
    for (const action of program.actions) {
      if (action.kind === "move") {
        const distance = action.amount * 24;
        if (action.direction === "forward") x += distance;
        if (action.direction === "backward") x -= distance;
        if (action.direction === "left") x -= distance;
        if (action.direction === "right") x += distance;
      } else if (action.kind === "jump") y -= 42;
      else if (action.kind === "dodge") x += 38;
    }
    const offset = { x: Math.max(-180, Math.min(180, x)), y };
    setPreviewOffset(offset);
    setAnimation("move");
    setSourceError("");
    setExecutionLog(program.actions.map((action) => action.kind === "move" ? `Character moved ${action.direction} ${action.amount} step(s).` : `Character performed ${action.kind}.`));
    onSaveChange({ ...save, movementCode });
    window.setTimeout(() => setAnimation("idle"), 700);
  };

  const previewAi = () => {
    try {
      const program = compileSkill(aiCode);
      const result = executeSkill(program, {
        hp: Math.max(1, Math.round(hero.hp * 0.22)),
        maxHp: hero.hp,
        mana: hero.mana,
        maxMana: hero.mana,
        shield: 0,
        enemyHp: 100,
        enemyDefense: 10,
        enemyNear: true,
        enemyAttacking: true,
        position: 1,
      });
      setExecutionLog(result.log.length ? result.log : ["No conditions matched in this test scenario."]);
      setSourceError("");
      onSaveChange({ ...save, aiCode });
      setAnimation(result.animations.at(-1) ?? "idle");
    } catch (error) {
      setSourceError(error instanceof Error ? error.message : "AI script could not be tested.");
    }
  };

  const runQuest = (level: number) => {
    try {
      const program = compileSkill(code);
      const quest = quests.find((item) => item.level === level);
      if (!quest) return;
      const commandPresent = quest.command === "ifHPBelow"
        ? code.includes("ifHPBelow(")
        : quest.command === "ifEnemyNear"
          ? code.includes("ifEnemyNear(") || code.includes("ifEnemyAttacks(") || code.includes("ifManaLow(")
          : quest.command === "dodge"
            ? program.actions.some((action) => action.kind === "dodge" || action.kind === "jump")
            : quest.command === "burn"
              ? program.actions.some((action) => action.kind === "burn" || action.kind === "freeze")
              : program.actions.some((action) => action.kind === quest.command);
      if (!commandPresent) {
        setQuestMessage(`Not complete yet. ${quest.prompt}`);
        return;
      }
      const test = executeSkill(program, {
        hp: level === 3 ? 20 : 70,
        maxHp: 100,
        mana: level === 7 ? 10 : 100,
        maxMana: 100,
        shield: 0,
        enemyHp: 100,
        enemyDefense: 0,
        enemyNear: true,
        enemyAttacking: true,
        position: level === 2 || level === 8 ? 3 : 1,
      });
      const testPassed = level === 1
        ? test.state.enemyHp < 100
        : level === 2
          ? test.state.position < 3 && test.state.enemyHp < 100
          : level === 3
            ? test.state.hp > 20
            : level === 4
              ? test.state.hp > 70
              : level === 5
                ? test.animations.includes("jump") || test.animations.includes("dodge")
                : level === 6
                  ? (test.state.enemyBurn ?? 0) > 0 || (test.state.enemyFreeze ?? 0) > 0
                  : level === 7
                    ? test.animations.length > 0
                    : test.state.position < 3 && test.state.enemyHp < 100;
      if (!testPassed) {
        setQuestMessage(`The script compiled, but the test scenario failed. ${quest.prompt}`);
        return;
      }
      if (save.completedQuests.includes(level)) {
        setQuestMessage("Quest already completed. Your reward has been saved.");
        return;
      }
      const reward = 25 + level * 10;
      const xp = save.xp + reward;
      onSaveChange({
        ...save,
        code,
        completedQuests: [...save.completedQuests, level],
        xp,
        heroes: { ...save.heroes, [activeHero.id]: evolveHero(hero, xp) },
      });
      setQuestMessage(`Quest complete! +${reward} XP. The code compiled and passed the command check.`);
    } catch (error) {
      setQuestMessage(error instanceof Error ? error.message : "Fix the code error before submitting.");
    }
  };

  const startBattle = () => {
    setBattle(freshBattle(hero, enemyDefense));
    setBattleLog([`${enemyName} enters the arena. Move into range before using close combat skills.`]);
    setBattleTurn(1);
    setCooldowns({});
    setExecutionLog([]);
    setSourceError("");
  };

  const castSkill = (source = code) => {
    if (!battle || battle.hp <= 0 || battle.enemyHp <= 0) return;
    const program = compile(source);
    if (!program) return;
    const skillKey = program.name.toLowerCase();
    if ((cooldowns[skillKey] ?? 0) > 0) {
      const message = `${program.name} is cooling down for ${cooldowns[skillKey]} more turn${cooldowns[skillKey] === 1 ? "" : "s"}. Use another skill or take a guard turn.`;
      setSourceError(message);
      setExecutionLog([message]);
      setBattleLog((entries) => [...entries, message].slice(-30));
      return;
    }
    const criticalPending = hero.speed > 60 && battleTurn % 3 === 0;
    const moved = { ...battle, enemyNear: battle.position <= 2, enemyAttacking: true, criticalPending };
    const action = executeSkill(program, moved);
    let next = action.state;
    const enemyLines = [...action.log];
    if (next.enemyHp > 0) {
      if ((next.enemyFreeze ?? 0) > 0) {
        next = { ...next, enemyFreeze: (next.enemyFreeze ?? 0) - 1 };
        enemyLines.push("The frozen challenger loses their turn.");
      } else {
        const burn = (next.enemyBurn ?? 0) > 0 ? 8 : 0;
        const remainingEnemyHp = Math.max(0, next.enemyHp - burn);
        if (burn) enemyLines.push(`Burn dealt ${burn} damage to the challenger.`);
        if (remainingEnemyHp <= 0) {
          next = { ...next, enemyHp: 0, enemyBurn: Math.max(0, (next.enemyBurn ?? 0) - 1) };
        } else {
        const incoming = Math.max(4, enemyDamage - hero.defense * 0.18);
        const absorbed = Math.min(next.shield, incoming);
        const hit = next.dodgeNext ? 0 : Math.round(incoming - absorbed);
        next = {
          ...next,
          enemyHp: remainingEnemyHp,
          hp: Math.max(0, next.hp - hit),
          shield: Math.max(0, next.shield - absorbed),
          enemyBurn: Math.max(0, (next.enemyBurn ?? 0) - 1),
          dodgeNext: false,
        };
        enemyLines.push(next.dodgeNext === false && hit === 0 ? "You avoided the incoming attack." : `The challenger struck for ${hit} damage.`);
        }
      }
    }
    setBattle(next);
    setBattleTurn((turn) => turn + 1);
    setCooldowns((current) => ({
      ...Object.fromEntries(Object.entries(current).map(([name, turns]) => [name, Math.max(0, turns - 1)])),
      [skillKey]: program.cooldown,
    }));
    setBattleLog((entries) => [...entries, `${program.name}:`, ...enemyLines].slice(-30));
    setExecutionLog(enemyLines);
    setAnimation(action.animations.at(-1) ?? "idle");

    const won = next.enemyHp <= 0;
    const lost = next.hp <= 0;
    if (won || lost) {
      const reward = won ? 100 : 20;
      const xp = save.xp + reward;
      const result = won ? `Victory over the challenger · +${reward} XP` : `Defeat recorded · +${reward} recovery XP`;
      onSaveChange({
        ...save,
        code: source,
        xp,
        battleHistory: [result, ...save.battleHistory].slice(0, 20),
        heroes: {
          ...save.heroes,
          [activeHero.id]: evolveHero(hero, xp, {
            wins: hero.wins + (won ? 1 : 0),
            losses: hero.losses + (lost ? 1 : 0),
          }),
        },
      });
      setBattleLog((entries) => [...entries, `${result}.`].slice(-30));
    }
  };

  const selectSnippet = (snippet: string) => updateCode(`${code.trimEnd()}\n${snippet}`);

  return (
    <div className="studio-overlay">
      <section className="codex-studio" role="dialog" aria-modal="true" aria-label="CODEX Game Studio">
        <header className="studio-topbar">
          <div className="studio-brand"><span>✦</span><strong>CODEX</strong><small>PLAYER WORKSHOP</small></div>
          <div className={`studio-save-status ${saveError ? "error" : ""}`} title={saveError || "Saved on this browser only"}><i /> {saveError ? "SAVE ERROR" : "LOCAL SAVE ACTIVE"}</div>
          <button type="button" className="studio-close" onClick={onClose} aria-label="Close CODEX Studio">×</button>
        </header>
        <div className="studio-body">
          <nav className="studio-nav" aria-label="CODEX features">
            {navigation.map((item) => <button key={item.id} type="button" className={panel === item.id ? "active" : ""} onClick={() => { setPanel(item.id); setSourceError(""); }}>
              <span>{item.icon}</span>{item.label}
            </button>)}
          </nav>
          <main className="studio-content">
            {panel === "learn" && <BeginnerLearning
              save={save}
              hero={hero}
              heroId={activeHero.id}
              heroArt={playerFallbackArt}
              onSaveChange={onSaveChange}
              onNavigateToCode={() => setPanel("code")}
            />}

            {panel === "hero" && <section className="studio-hero-view">
              <div className="studio-section-heading"><span>HERO LAB · ORIGINAL IDENTITY</span><h1>{hero.name || activeHero.name}, your legacy.</h1><p>Uploaded artwork is shown as-is and stays attached to this character on this browser.</p></div>
              <div className="studio-hero-card">
                <div className="studio-hero-image">
                  {heroVisualSrc ? <Image src={heroVisualSrc} alt={playerImageName} fill unoptimized sizes="(max-width: 700px) 65vw, 360px" style={{ filter: heroFilter }} /> : <div className="studio-fallback-art">{playerFallbackArt}</div>}
                </div>
                <div className="studio-hero-info">
                  <label>HERO NAME<input value={hero.name} maxLength={24} onChange={(event) => updateHero({ name: event.target.value })} /></label>
                  <div className="studio-level"><span>LEVEL {hero.level}</span><b>{hero.xp % 100}/100 XP</b><i><em style={{ width: `${hero.xp % 100}%` }} /></i></div>
                  <div className="studio-stat-grid"><span>HP <b>{hero.hp}</b></span><span>MANA <b>{hero.mana}</b></span><span>ATTACK <b>{hero.attack}</b></span><span>DEFENSE <b>{hero.defense}</b></span><span>SPEED <b>{hero.speed}</b></span><span>WINS <b>{hero.wins}</b></span></div>
                  <p className="studio-preservation-note">{playerIsWitch ? "THE ASHEN WITCH · Her chosen artwork remains the original source; an uploaded replacement is stored separately for this identity." : "ORIGINAL HERO MODE · The uploaded file is not cropped, regenerated, or edited. Use a transparent PNG for an isolated character."}</p>
                  <div className="studio-image-actions"><label>UPLOAD ORIGINAL IMAGE<input type="file" accept="image/*" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) onHeroImageUpload(file); }} /></label><button type="button" onClick={onUseReferenceImage}>USE PROVIDED PORTRAIT</button>{heroImage && <button type="button" onClick={onClearHeroImage}>USE CLASS ART</button>}</div>
                  {heroImageError && <p className="studio-image-error" role="alert">{heroImageError}</p>}
                  {save.battleHistory.length > 0 && <div className="studio-history"><b>RECENT BATTLES</b>{save.battleHistory.slice(0, 3).map((entry, index) => <span key={`${index}-${entry}`}>{entry}</span>)}</div>}
                  <button type="button" className="studio-primary" onClick={() => setPanel("battle")}>ENTER BATTLE ARENA →</button>
                </div>
              </div>
              <HeroImageEditor
                key={`${activeHero.id}:${heroImage?.src ?? "class-art"}`}
                image={heroImage}
                fallback={playerFallbackArt}
                saved={heroCustomization}
                presets={heroPresets}
                onSave={(value) => onSaveChange({ ...save, heroCustomizations: { ...heroCustomizations, [activeHero.id]: value } })}
                onSavePreset={(name, value) => onSaveChange({ ...save, heroPresets: { ...heroPresets, [name]: value } })}
              />
            </section>}

            {panel === "code" && <section className="studio-editor-view">
              <div className="studio-section-heading"><span>CODE LAB · SAFE SKILL LANGUAGE</span><h1>Write the move. Cast the spell.</h1>              <p>Only approved CODEX commands are parsed. Numeric variables and repeat blocks are bounded; arbitrary JavaScript, browser APIs, and property access are rejected.</p></div>
              <div className="studio-code-layout">
                <div className="studio-editor-card">
                  <div className="studio-editor-title"><span>✦ skill.codex</span><i>SAFE PARSER · 24 ACTION LIMIT</i></div>
                  <CodexCodeEditor value={code} label="CODEX skill editor" onChange={updateCode} />
                  <div className="studio-editor-actions">
                    <button type="button" onClick={() => { updateCode(initialSkillCode); setCompiled(null); }}>RESET</button>
                    <button type="button" onClick={() => compile()}>COMPILE</button>
                    <button type="button" onClick={saveSkill}>SAVE SKILL</button>
                    <button type="button" className="studio-primary" onClick={() => { setPanel("battle"); if (!battle) startBattle(); }}>TEST IN ARENA →</button>
                  </div>
                </div>
                <aside className="studio-reference">
                  <h2>COMMANDS</h2>
                  <p>Click a command to add it to your script.</p>
                  {['attack(40);', 'heavyAttack(60);', 'heal(20);', 'shield(15);', 'defend();', 'move("forward", 2);', 'jump();', 'dodge();', 'burn(2);', 'freeze(2);', 'restoreMana(20);'].map((snippet) => <button type="button" key={snippet} onClick={() => selectSnippet(snippet)}><code>{snippet}</code><span>+</span></button>)}
                  <details><summary>VARIABLES · CONDITIONS · REPEAT</summary><code>{'let power = 40;\nrepeat(2) {\n  attack(power);\n}'}</code><code>{'ifHPBelow(30) {\n  heal(20);\n}'}</code><code>{'ifEnemyNear("attack") {\n  attack(30);\n}'}</code><code>{'ifEnemyAttacks() {\n  dodge();\n}'}</code><code>{'ifManaLow() {\n  defend();\n}'}</code></details>
                </aside>
              </div>
              <div className={`studio-output ${sourceError ? "error" : ""}`} role="status">
                <div><b>{sourceError ? "COMPILATION ERROR" : compiled ? `READY · ${compiled.name}` : "COMPILER OUTPUT"}</b>{compiled && <span>{compiled.damage} DMG · {compiled.manaCost} MANA · {compiled.range} RANGE</span>}</div>
                {sourceError ? <p>{sourceError}</p> : executionLog.length ? executionLog.map((line, index) => <p key={`${index}-${line}`}>{line}</p>) : <p>Compile the sample, edit commands, and save your skill to reuse it.</p>}
                {compiled && <small>Effects: {compiled.effects.join(", ") || "none"} · Heal {compiled.healing} · Shield {compiled.shield} · Cooldown {compiled.cooldown} turn(s)</small>}
              </div>
            </section>}

            {panel === "movement" && <section className="studio-movement-view">
              <div className="studio-section-heading"><span>MOVEMENT LAB · SCRIPT PREVIEW</span><h1>Program your footwork.</h1><p>Movement commands change the preview position and trigger timed movement animation.</p></div>
              <div className="studio-movement-stage">
                <div className="studio-range-mark"><i /><i /><i /><i /><i /><i /><i /></div>
                <div className={`studio-moving-hero ${animation}`} style={{ transform: `translate(${previewOffset.x}px, ${previewOffset.y}px)` }}>
                  {heroVisualSrc ? <Image src={heroVisualSrc} alt={playerImageName} fill unoptimized sizes="240px" style={{ filter: heroFilter }} /> : <div className="studio-fallback-art">{playerFallbackArt}</div>}
                </div>
                <span className="studio-move-label">MOVEMENT PREVIEW · IMAGE ARTWORK STAYS UNMODIFIED</span>
              </div>
              <div className="studio-editor-card movement-editor"><div className="studio-editor-title"><span>movement.codex</span><i>MOVE · JUMP · DODGE ONLY</i></div>
                <CodexCodeEditor value={movementCode} label="Movement script editor" minHeight={148} onChange={(value) => { setMovementCode(value); onSaveChange({ ...save, movementCode: value }); setSourceError(""); }} />
                <div className="studio-editor-actions"><button type="button" onClick={() => { setPreviewOffset({ x: 0, y: 0 }); setMovementCode(initialMovementCode); onSaveChange({ ...save, movementCode: initialMovementCode }); }}>RESET</button><button type="button" className="studio-primary" onClick={compileMovement}>RUN MOVEMENT →</button></div>
              </div>
              {(sourceError || executionLog.length > 0) && <div className={`studio-output ${sourceError ? "error" : ""}`}>{sourceError || executionLog.map((line) => <p key={line}>{line}</p>)}</div>}
            </section>}

            {panel === "ai" && <section className="studio-ai-view">
              <div className="studio-section-heading"><span>HERO AI · CONDITIONAL STRATEGIES</span><h1>Teach your hero when to act.</h1><p>Run a test scenario with 22% HP, an enemy in range, and an incoming attack.</p></div>
              <div className="studio-mode-switch" aria-label="Combat control mode">{(["manual", "code", "ai"] as const).map((mode) => <button type="button" key={mode} className={combatMode === mode ? "active" : ""} onClick={() => setCombatMode(mode)}>{mode.toUpperCase()} CONTROL</button>)}</div>
              <div className="studio-editor-card"><div className="studio-editor-title"><span>behavior.codex</span><i>CONDITIONS · BOUNDED REPEAT</i></div><CodexCodeEditor value={aiCode} label="Hero AI behavior editor" onChange={(value) => { setAiCode(value); onSaveChange({ ...save, aiCode: value }); setSourceError(""); }} /><div className="studio-editor-actions"><button type="button" onClick={() => { const value = `ifHPBelow(30) {\n  heal(20);\n}\nifEnemyAttacks() {\n  dodge();\n}\nifEnemyNear("attack") {\n  attack(30);\n}`; setAiCode(value); onSaveChange({ ...save, aiCode: value }); }}>RESET</button><button type="button" className="studio-primary" onClick={previewAi}>TEST STRATEGY →</button></div></div>
              {sourceError && <div className="studio-output error">{sourceError}</div>}
              {executionLog.length > 0 && <div className="studio-output"><b>TEST ACTIONS</b>{executionLog.map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}</div>}
              <button type="button" className="studio-primary" onClick={() => { setCombatMode("ai"); setPanel("battle"); if (!battle) startBattle(); }}>USE AI CONTROL IN BATTLE →</button>
            </section>}

            {panel === "skills" && <section className="studio-skills-view">
              <div className="studio-section-heading"><span>SKILL LIBRARY · YOUR CODE</span><h1>Keep the abilities you build.</h1><p>Saved skills stay in this browser&apos;s local game save and can be loaded straight into CODE LAB.</p></div>
              {save.savedSkills.length === 0 ? <div className="studio-empty"><span>✦</span><h2>No saved skills yet.</h2><p>Open Code Lab, compile a skill, then choose Save Skill.</p><button type="button" className="studio-primary" onClick={() => setPanel("code")}>OPEN CODE LAB →</button></div> : <div className="studio-skill-list">{save.savedSkills.map((skill) => <article key={skill.id}><div><small>SAVED SKILL</small><h2>{skill.name}</h2><p>{skill.summary.damage} damage · {skill.summary.manaCost} mana · range {skill.summary.range} · cooldown {skill.summary.cooldown ?? 1} turn(s)</p><code>{skill.source}</code></div><div><button type="button" onClick={() => { updateCode(skill.source); setPanel("code"); }}>EDIT</button><button type="button" className="studio-primary" onClick={() => { updateCode(skill.source); setPanel("battle"); startBattle(); }}>BATTLE</button><button type="button" onClick={() => onSaveChange({ ...save, savedSkills: save.savedSkills.filter((item) => item.id !== skill.id) })}>DELETE</button></div></article>)}</div>}
            </section>}

            {panel === "quests" && <section className="studio-quests-view">
              <div className="studio-section-heading"><span>CODING QUEST · EARN XP</span><h1>Learn by building combat logic.</h1><p>Each submission is parsed and checked against the required command or condition. One-time rewards update your saved hero level.</p></div>
              <div className="studio-quest-editor"><label>QUEST SCRIPT<CodexCodeEditor value={code} label="Quest code editor" minHeight={160} onChange={updateCode} /></label><div className={`studio-output ${questMessage.includes("Not complete") || questMessage.includes("Line ") ? "error" : ""}`}>{questMessage || "Choose a quest to test your script and claim its XP reward."}</div></div>
              <div className="studio-quest-list">{quests.map((quest) => <article key={quest.level} className={save.completedQuests.includes(quest.level) ? "completed" : ""}><span>LEVEL {quest.level}</span><div><h2>{quest.title}</h2><p>{quest.prompt}</p><small>REWARD · {25 + quest.level * 10} XP</small></div><button type="button" onClick={() => runQuest(quest.level)}>{save.completedQuests.includes(quest.level) ? "COMPLETED" : "TEST & SUBMIT"}</button></article>)}</div>
            </section>}

            {panel === "battle" && <section className="studio-battle-view">
              <div className="studio-section-heading"><span>BATTLE ARENA · TURN-BASED CODE COMBAT</span><h1>Make your code matter.</h1><p>Move into range, manage mana, read the battle log, and win XP using your saved skills.</p></div>
              {!battle && <div className="studio-empty"><span>⚔</span><h2>Ready to enter the arena?</h2><p>{playerIsWitch ? "Your Witch faces the champion you selected. Battles and rewards are saved locally." : "Your hero faces the Ashen Witch. Battles and rewards are saved locally."}</p><button type="button" className="studio-primary" onClick={startBattle}>START BATTLE →</button></div>}
              {battle && <div className="studio-arena-wrap">
                <div className="studio-arena">
                  <article className={`studio-combatant player ${animation}`} style={{ transform: `translateX(${(3 - battle.position) * 18 + (battle.lane ?? 0) * 30}px)` }}><div className={`studio-combat-image ${battle.shield > 0 ? "shielded" : ""}`}>{heroVisualSrc ? <Image src={heroVisualSrc} alt={playerImageName} fill unoptimized sizes="(max-width: 700px) 45vw, 300px" style={{ filter: heroFilter }} /> : <div className="studio-fallback-art">{playerFallbackArt}</div>}</div><b>{hero.name || activeHero.name} · LV {hero.level}</b><div className="studio-bars"><label>HP {battle.hp}/{battle.maxHp}<i><em style={{ width: `${battle.hp / battle.maxHp * 100}%` }} /></i></label><label>MANA {battle.mana}/{battle.maxMana}<i><em className="mana" style={{ width: `${battle.mana / battle.maxMana * 100}%` }} /></i></label><label>SHIELD {battle.shield}</label></div></article>
                  <div className="studio-duel-mark"><span>VS</span><i>TURN {battleTurn}</i><b>POSITION {battle.position}/10</b></div>
                  <article className={`studio-combatant enemy ${(battle.enemyBurn ?? 0) > 0 ? "burning" : ""} ${(battle.enemyFreeze ?? 0) > 0 ? "frozen" : ""}`}><div className="studio-combat-image">{playerIsWitch ? opponentVisualSrc ? <Image src={opponentVisualSrc} alt={opponentImage?.name ?? selectedHero.name} fill unoptimized sizes="(max-width: 700px) 45vw, 300px" style={{ filter: `brightness(${opponentCustomization.characterBrightness}%) hue-rotate(${opponentCustomization.hue}deg) saturate(${opponentCustomization.saturation}%)` }} /> : <div className="studio-fallback-art">{rivalFallbackArt}</div> : <Image src={witchVisualSrc} alt={witchImage.name} fill unoptimized sizes="(max-width: 700px) 45vw, 300px" style={{ filter: `brightness(${witchCustomization.characterBrightness}%) hue-rotate(${witchCustomization.hue}deg) saturate(${witchCustomization.saturation}%)` }} />}{(battle.enemyBurn ?? 0) > 0 && <span className="studio-status-effect flame-effect" aria-label="Burn effect" />}{(battle.enemyFreeze ?? 0) > 0 && <span className="studio-status-effect frost-effect" aria-label="Freeze effect" />}</div><b>{enemyName} · LV {hero.level}</b><div className="studio-bars"><label>HP {battle.enemyHp}/150<i><em className="enemy-hp" style={{ width: `${battle.enemyHp / 150 * 100}%` }} /></i></label><label>STATUS {(battle.enemyBurn ?? 0) > 0 ? "BURNING" : (battle.enemyFreeze ?? 0) > 0 ? "FROZEN" : "READY"}</label></div></article>
                </div>
                {(battle.hp <= 0 || battle.enemyHp <= 0) ? <div className="studio-battle-result"><h2>{battle.enemyHp <= 0 ? "VICTORY" : "DEFEAT"}</h2><button type="button" className="studio-primary" onClick={startBattle}>REMATCH →</button></div> : <div className="studio-battle-controls">
                  <div className="studio-mode-switch">{(["manual", "code", "ai"] as const).map((mode) => <button type="button" key={mode} className={combatMode === mode ? "active" : ""} onClick={() => setCombatMode(mode)}>{mode.toUpperCase()}</button>)}</div>
                  {combatMode === "manual" ? <div className="studio-manual-actions"><button type="button" onClick={() => castSkill('skill("Quick Strike");\nmove("forward", 2);\nattack(30);')}>QUICK STRIKE · 8 MANA</button><button type="button" onClick={() => castSkill('skill("Iron Guard");\nshield(24);\nattack(18);')}>GUARD · 14 MANA</button><button type="button" onClick={() => castSkill('skill("Second Wind");\nheal(22);\ndodge();')}>SECOND WIND · 15 MANA</button></div>
                    : combatMode === "ai" ? <button type="button" className="studio-primary" onClick={() => castSkill(aiCode)}>RUN AI TURN →</button>
                      : <button type="button" className="studio-primary" onClick={() => castSkill(code)}>CAST CODED SKILL →</button>}
                  <button type="button" onClick={() => castSkill(`skill("Guard Turn ${battleTurn}");\nrestoreMana(10);`)}>GUARD / WAIT · RECOVER 10 MANA</button>
                  <button type="button" onClick={() => { setPanel("code"); setSourceError(""); }}>EDIT SKILL</button>
                  {save.savedSkills.slice(0, 4).map((skill) => <button type="button" key={skill.id} onClick={() => { updateCode(skill.source); castSkill(skill.source); }}>CAST · {skill.name}</button>)}
                </div>}
                <div className="studio-battle-log" aria-live="polite"><b>BATTLE LOG</b>{battleLog.slice(-8).map((line, index) => <p key={`${index}-${line}`}>{line}</p>)}</div>
              </div>}
            </section>}
          </main>
        </div>
      </section>
    </div>
  );
}
