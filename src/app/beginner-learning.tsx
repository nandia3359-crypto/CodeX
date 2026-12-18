"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { CodexCodeError, compileSkill, executeSkill } from "@/lib/codex-runtime";
import { initialLearningProgress, type GameSave, type HeroProgress, type LearningProgress } from "@/lib/game-save";

const targetCode = "attack(20);";
const keyboardRows = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"],
  ["Shift", "z", "x", "c", "v", "b", "n", "m", "(", ")", "Backspace"],
  ["Space", "Enter"],
];
const symbolKeys = ['"', "'", "{", "}", "[", "]", "=", "+", "-", "*", "/", "<", ">"];

const words = {
  mn: {
    eyebrow: "CODEX · АНХНЫ ХИЧЭЭЛ",
    title: "Код бичиж баатраа хөдөлгөе.",
    intro: "Программчлал гэдэг нь компьютерт хийх ажлыг нь алхам алхмаар заахыг хэлнэ. Код бол тэр зааврыг бичдэг хэл. Чи өмнө нь код бичиж байгаагүй байсан ч энэ хичээлээс эхэлж болно.",
    commandTitle: "Өнөөдрийн даалгавар",
    commandText: "Баатраараа дайралт хийлгэх нэг мөр зааврыг бичээд ажиллуул.",
    codeLessonLabel: "01 / КОД БОЛ ЗААВАР",
    firstQuestLabel: "АНХНЫ ДААЛГАВАР · +25 XP",
    keyboardEyebrow: "ГАРЫН ДАСГАЛ · СОНГОЛТООР · ЦАГИЙН ХЯЗГААРГҮЙ",
    editorFilename: "01 · АНХНЫ КОМАНД.CDX",
    languageDefinition: "CODEX бол тоглоомын командын хэл. Командын нэр, хаалт доторх утга, төгсгөлийн тэмдэг нь ямар үйлдэл хийхийг тодорхойлно.",
    runDefinition: "Ажиллуулахад CODEX кодыг уншиж, дүрмийг шалгаад баатарт үйлдэл хийлгэнэ. Алдаа байвал засаж дахин ажиллуулж болно.",
    explainTitle: "Энэ код юу хэлж байна вэ?",
    commandMeaning: "attack гэдэг нь дайрах үйлдэл.",
    amountMeaning: "(20) гэдэг нь хүчний хэмжээ.",
    endMeaning: "; нь энэ заавар дууссаныг хэлнэ.",
    keyboardAction: "Дараагийн алхам: гар дээр туршиж бичих",
    whatIsCode: "Код гэж юу вэ?",
    whatIsCodeText: "Компьютер өөрөө юу хийхээ таадаггүй. Бид түүнд ойлгох заавар бичнэ. CODEX-д зөвшөөрөгдсөн командууд л баатарт нөлөөлнө.",
    keyboardTitle: "Зөв товчийг олоорой",
    keyboardText: "Дараагийн хэрэгтэй тэмдэг тодорно. Бодит гараар бич, эсвэл дэлгэцийн товчийг дар. Алдахад оноо хасахгүй.",
    typeLabel: "Дараах мөрийг бич",
    tapKeyboard: "Дэлгэцийн гараас товшиж болно",
    nextKey: "ДАРААГИЙН ТОВЧ",
    back: "Буцах",
    continue: "Үргэлжлүүлэх",
    codeTitle: "Одоо кодоо ажиллуулъя",
    codeText: "Дээрх мөрийг өөрчилж туршиж болно. Зөвхөн CODEX-ийн зөвшөөрсөн үйлдэл ажиллана. Алдаа гарвал яг аль мөрийг засахыг тайлбарлана.",
    run: "КОД АЖИЛЛУУЛАХ",
    successTitle: "Анхны команд амжилттай!",
    successText: "Чи код бичээд ажиллууллаа. Баатар чинь довтолж, өрсөлдөгчийн HP бодитоор буурлаа.",
    syntaxError: "Кодын алдаа",
    syntaxErrorLine: (line: number, message: string) => `Кодын алдаа · ${line}-р мөр: ${message}`,
    logicError: "Код ажилласан ч даалгавар биелсэнгүй: өрсөлдөгчийн HP буурсангүй. Дайрах үйлдлийг олж үз, эсвэл сэжүүр ашигла.",
    attackResult: (damage: number, before: number, after: number) => `Баатар чинь attack командыг ажиллуулж ${damage} хохирол учруулав. Өрсөлдөгчийн HP: ${before} → ${after}.`,
    hints: ["Бяцхан сэжүүр", "Командын тайлбар", "Төстэй жишээ", "Алхамчилсан тусламж", "Бүрэн тайлбар"],
    hintTexts: [
      "Баатарт үйлдэл заах команд attack гэдэг үгээр эхэлнэ.",
      "Командын дараах хаалт дотор хүчний тоог бичнэ.",
      "Жишээ: shield(10); — 10 хэмжээтэй хамгаалалт үүсгэнэ.",
      "Эхлээд attack гэж бич, дараа нь (20), төгсгөлд ; нэм.",
      "attack(20); нь дайралтын командыг 20 хүчээр ажиллуулаад мөрийг цэглэж дуусгана.",
    ],
    hintButton: "Сэжүүр авах",
    mastery: "КОДЫН МЭДЛЭГ",
    heroLevel: "БААТРЫН ТҮВШИН",
    heroFallback: "БААТАР",
    accuracy: "ГАРЫН ДАСГАЛЫН ОНОВЧ",
    accuracyEmpty: "Дасгал эхлээгүй",
    lessonSteps: "Хичээлийн алхмууд",
    keyboardAria: "Дэлгэцийн QWERTY гар",
    symbolsAria: "Программчлалын тэмдэгтүүд",
    firstBadgeLabel: "АНХНЫ МӨР · АНХНЫ КОД",
    editCodeLabel: "КОДОО ЭНД ЗАСАЖ БИЧЭЭРЭЙ",
    codeEditorAria: "CODEX код бичих талбар",
    practiceAgain: "Дахин дадлага хийх",
    openCodeLab: "CODE LAB НЭЭХ",
    noProgress: "Алхам бүр автоматаар энэ хөтөч дээр хадгалагдана.",
    keyHelp: "Зөв товчийг гараар эсвэл дэлгэцээс сонгоно. Backspace курсорын өмнөх эсвэл сонгосон тэмдэгтийг арилгана.",
    shiftHint: "Энэ команд жижиг үсгээр бичигддэг тул Shift хэрэггүй.",
    correct: "Зөв товч! Дараагийнхыг олоорой.",
    incorrect: "Зүгээр ээ — тодорсон товчийг хайгаад дахин оролдоорой.",
    typingDone: "Гоё! Одоо бичсэн кодоо ажиллуул.",
    introStep: "1 · ОЙЛГОХ",
    keyboardStep: "2 · БИЧИХ",
    codeStep: "3 · АЖИЛЛУУЛАХ",
    output: "ҮР ДҮН",
    opponentHp: "Өрсөлдөгчийн HP",
    nextLesson: "Дараагийн сэдэв: хувьсагч. Эхний хичээлээ бататгасны дараа үргэлжлүүлнэ.",
    replayNoReward: "Энэ хичээлийн шагналыг авсан байна. Дахин дадлага хийж болно.",
  },
  en: {
    eyebrow: "CODEX · FIRST LESSON",
    title: "Write code. Move your hero.",
    intro: "Programming means giving a computer step-by-step instructions. Code is the language we use to write those instructions. You can start here even if you have never coded before.",
    commandTitle: "Today's mission",
    commandText: "Write and run one instruction that makes your hero attack.",
    codeLessonLabel: "01 / CODE IS INSTRUCTIONS",
    firstQuestLabel: "FIRST MISSION · +25 XP",
    keyboardEyebrow: "KEYBOARD PRACTICE · OPTIONAL · NO TIME LIMIT",
    editorFilename: "01 · FIRST COMMAND.CDX",
    languageDefinition: "CODEX is a small command language for the game. A command name, a value in parentheses, and an ending symbol tell the hero what to do.",
    runDefinition: "When you run code, CODEX reads it, checks the rules, and asks your hero to act. If there is an error, you can fix it and run again.",
    explainTitle: "What does this code say?",
    commandMeaning: "attack means perform an attack.",
    amountMeaning: "(20) is the attack power.",
    endMeaning: "; marks the end of this instruction.",
    keyboardAction: "Next: try typing it",
    whatIsCode: "What is code?",
    whatIsCodeText: "A computer does not guess what to do. We write instructions it can understand. In CODEX, only approved commands can affect your hero.",
    keyboardTitle: "Find the right key",
    keyboardText: "The next character is highlighted. Type with a physical keyboard or tap the on-screen keys. Mistakes do not cost points.",
    typeLabel: "Type this line",
    tapKeyboard: "You can tap the on-screen keyboard",
    nextKey: "NEXT KEY",
    back: "Back",
    continue: "Continue",
    codeTitle: "Now run your code",
    codeText: "Try changing the line above. Only approved CODEX actions can run. If there is an error, the lesson will explain which line to fix.",
    run: "RUN CODE",
    successTitle: "First command complete!",
    successText: "You wrote and ran code. Your hero attacked and the opponent's HP went down.",
    syntaxError: "Code error",
    syntaxErrorLine: (line: number, message: string) => `Code error · line ${line}: ${message}`,
    logicError: "The code ran, but the mission is not complete because the opponent's HP did not change. Look for an attack action or use a hint.",
    attackResult: (damage: number, before: number, after: number) => `Your hero ran the attack command and dealt ${damage} damage. Opponent HP: ${before} → ${after}.`,
    hints: ["Small clue", "Command meaning", "Similar example", "Step-by-step help", "Full explanation"],
    hintTexts: [
      "The command that tells your hero to attack starts with attack.",
      "Write the power number inside the parentheses.",
      "Example: shield(10); creates a shield with strength 10.",
      "First write attack, then (20), and add ; at the end.",
      "attack(20); performs an attack with power 20 and ends the instruction.",
    ],
    hintButton: "Get a hint",
    mastery: "CODING MASTERY",
    heroLevel: "HERO LEVEL",
    heroFallback: "HERO",
    accuracy: "KEY PRACTICE ACCURACY",
    accuracyEmpty: "Practice not started",
    lessonSteps: "Lesson steps",
    keyboardAria: "Virtual QWERTY keyboard",
    symbolsAria: "Programming symbols",
    firstBadgeLabel: "FIRST LINE · FIRST CODE",
    editCodeLabel: "EDIT YOUR CODE HERE",
    codeEditorAria: "CODEX code editor",
    practiceAgain: "Practice again",
    openCodeLab: "OPEN CODE LAB",
    noProgress: "Each step is saved automatically in this browser.",
    keyHelp: "Type with a physical or on-screen key. Backspace removes the character before the cursor or the selection.",
    shiftHint: "This command uses lowercase letters, so Shift is not needed.",
    correct: "Correct key! Find the next one.",
    incorrect: "That's okay — find the highlighted key and try again.",
    typingDone: "Nice! Now run the code you typed.",
    introStep: "1 · UNDERSTAND",
    keyboardStep: "2 · TYPE",
    codeStep: "3 · RUN",
    output: "RESULT",
    opponentHp: "Opponent HP",
    nextLesson: "Next topic: variables. Continue after mastering this first lesson.",
    replayNoReward: "You have already earned this lesson's reward. You can still practice again.",
  },
} as const;

function keyLabel(key: string) {
  if (key === " ") return "SPACE";
  if (key.length === 1) return key.toUpperCase();
  return key;
}

function recommendedFinger(key: string, language: "mn" | "en") {
  const leftPinky = new Set(["1", "q", "a", "z"]);
  const leftRing = new Set(["2", "w", "s", "x"]);
  const leftMiddle = new Set(["3", "e", "d", "c"]);
  const leftIndex = new Set(["4", "5", "r", "t", "f", "g", "v", "b"]);
  const rightIndex = new Set(["6", "7", "y", "u", "h", "j", "n", "m"]);
  const rightMiddle = new Set(["8", "i", "k"]);
  const rightRing = new Set(["9", "o", "l", "("]);
  const rightPinky = new Set(["0", "p", ";", ")"]);
  const finger = leftPinky.has(key) ? "leftPinky"
    : leftRing.has(key) ? "leftRing"
      : leftMiddle.has(key) ? "leftMiddle"
        : leftIndex.has(key) ? "leftIndex"
          : rightIndex.has(key) ? "rightIndex"
            : rightMiddle.has(key) ? "rightMiddle"
              : rightRing.has(key) ? "rightRing"
                : rightPinky.has(key) ? "rightPinky"
                  : null;
  const labels = language === "mn"
    ? { leftPinky: "зүүн чигчий", leftRing: "зүүн ядам", leftMiddle: "зүүн дунд", leftIndex: "зүүн долоовор", rightIndex: "баруун долоовор", rightMiddle: "баруун дунд", rightRing: "баруун ядам", rightPinky: "баруун чигчий" }
    : { leftPinky: "left pinky", leftRing: "left ring finger", leftMiddle: "left middle finger", leftIndex: "left index finger", rightIndex: "right index finger", rightMiddle: "right middle finger", rightRing: "right ring finger", rightPinky: "right pinky" };
  return finger ? labels[finger] : "";
}

export function BeginnerLearning({
  save,
  hero,
  heroId,
  heroArt,
  onSaveChange,
  onNavigateToCode,
}: {
  save: GameSave;
  hero: HeroProgress;
  heroId: string;
  heroArt: ReactNode;
  onSaveChange: (save: GameSave) => void;
  onNavigateToCode: () => void;
}) {
  const progress: LearningProgress = save.learning ?? initialLearningProgress;
  const text = words[progress.language];
  const [feedback, setFeedback] = useState("");
  const [output, setOutput] = useState("");
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [performed, setPerformed] = useState(false);
  const [opponentHp, setOpponentHp] = useState(50);
  const [resultStats, setResultStats] = useState<{ damage: number; before: number; after: number } | null>(null);
  const typed = progress.typedCode;
  const nextIndex = Array.from({ length: Math.min(typed.length, targetCode.length) + 1 }, (_, index) => index)
    .find((index) => typed[index] !== targetCode[index]) ?? targetCode.length;
  const nextCharacter = targetCode[nextIndex];
  const accuracy = progress.typingAttempts ? Math.round((progress.typingCorrect / progress.typingAttempts) * 100) : 0;
  const masteryLevel = Math.floor(progress.masteryXp / 100) + 1;
  const masteryIntoLevel = progress.masteryXp % 100;
  const completed = progress.completedLessons.includes(0);

  const updateProgress = (patch: Partial<LearningProgress>) => {
    onSaveChange({ ...save, learning: { ...progress, ...patch } });
  };

  const recordInput = (input: string) => {
    const candidate = input.slice(0, targetCode.length);
    let unchangedPrefix = 0;
    while (unchangedPrefix < typed.length && unchangedPrefix < candidate.length && typed[unchangedPrefix] === candidate[unchangedPrefix]) {
      unchangedPrefix++;
    }
    let unchangedSuffix = 0;
    while (
      unchangedSuffix < typed.length - unchangedPrefix &&
      unchangedSuffix < candidate.length - unchangedPrefix &&
      typed[typed.length - unchangedSuffix - 1] === candidate[candidate.length - unchangedSuffix - 1]
    ) {
      unchangedSuffix++;
    }
    const inserted = candidate.slice(unchangedPrefix, candidate.length - unchangedSuffix);
    let correct = 0;
    let wrong = false;
    for (let index = 0; index < inserted.length; index++) {
      if (inserted[index] === targetCode[unchangedPrefix + index]) correct++;
      else wrong = true;
    }
    const updated = wrong ? typed : candidate;
    updateProgress({
      typedCode: updated,
      typingCorrect: progress.typingCorrect + correct,
      typingAttempts: progress.typingAttempts + inserted.length,
    });
    setFeedback(wrong ? text.incorrect : inserted.length === 0 ? "" : updated.length === targetCode.length ? text.typingDone : text.correct);
  };

  const pressVirtualKey = (key: string) => {
    if (key === "Backspace") {
      updateProgress({ typedCode: typed.slice(0, -1) });
      setFeedback("");
      return;
    }
    if (key === "Shift") {
      setFeedback(text.shiftHint);
      return;
    }
    if (key === "Space" || key === "Enter") {
      setFeedback(text.incorrect);
      updateProgress({ typingAttempts: progress.typingAttempts + 1 });
      return;
    }
    recordInput(`${typed.slice(0, nextIndex)}${key}${typed.slice(nextIndex)}`);
  };

  const runLessonCode = () => {
    setOutput("");
    setErrorLine(null);
    setPerformed(false);
    setResultStats(null);
    setOpponentHp(50);
    try {
      const program = compileSkill(typed);
      if (!program.actions.some((action) => action.kind === "attack" || action.kind === "heavyAttack")) {
        setOutput(text.logicError);
        return;
      }
      const result = executeSkill(program, {
        hp: 100,
        maxHp: 100,
        mana: 100,
        maxMana: 100,
        shield: 0,
        enemyHp: 50,
        enemyDefense: 0,
        enemyNear: true,
        enemyAttacking: false,
        position: 1,
      });
      if (result.state.enemyHp >= 50) {
        setOutput(text.logicError);
        return;
      }

      setPerformed(true);
      setOpponentHp(result.state.enemyHp);
      setResultStats({ damage: 50 - result.state.enemyHp, before: 50, after: result.state.enemyHp });
      setOutput(text.attackResult(50 - result.state.enemyHp, 50, result.state.enemyHp));
      if (!completed) {
        const masteryXp = progress.masteryXp + 25;
        const heroXp = hero.xp + 25;
        const level = Math.floor(heroXp / 100) + 1;
        const levelsGained = Math.max(0, level - hero.level);
        const updatedHero: HeroProgress = {
          ...hero,
          xp: heroXp,
          level,
          hp: hero.hp + levelsGained * 6,
          mana: hero.mana + levelsGained * 4,
          attack: hero.attack + levelsGained * 2,
          defense: hero.defense + levelsGained,
        };
        onSaveChange({
          ...save,
          xp: save.xp + 25,
          heroes: { ...save.heroes, [heroId]: updatedHero },
          learning: {
            ...progress,
            masteryXp,
            completedLessons: [...progress.completedLessons, 0],
            firstLessonStep: 3,
          },
        });
      } else {
        updateProgress({ firstLessonStep: 3 });
        setOutput(`${text.attackResult(50 - result.state.enemyHp, 50, result.state.enemyHp)} ${text.replayNoReward}`);
      }
    } catch (error) {
      if (error instanceof CodexCodeError) {
        setErrorLine(error.line);
        setOutput(text.syntaxErrorLine(error.line, error.message.replace(/^Line \d+:\s*/, "")));
      } else {
        setOutput(error instanceof Error ? error.message : text.syntaxError);
      }
    }
  };

  const beginAgain = () => {
    updateProgress({ firstLessonStep: 1, typedCode: "" });
    setOutput("");
    setFeedback("");
    setErrorLine(null);
    setHintLevel(0);
    setPerformed(false);
  };

  return (
    <section className="studio-learning-view">
      <header className="studio-section-heading learning-heading">
        <div>
          <span>{text.eyebrow}</span>
          <h1>{text.title}</h1>
          <p>{text.intro}</p>
        </div>
        <button type="button" className="learning-language" onClick={() => updateProgress({ language: progress.language === "mn" ? "en" : "mn" })}>
          {progress.language === "mn" ? "ENGLISH" : "МОНГОЛ"}
        </button>
      </header>

      <div className="learning-progress-grid">
        <article className="learning-progress-card">
          <span>{text.mastery}</span><b>LV {masteryLevel}</b>
          <i><em style={{ width: `${masteryIntoLevel}%` }} /></i>
          <small>{masteryIntoLevel}/100 XP · {text.noProgress}</small>
        </article>
        <article className="learning-progress-card hero">
          <span>{text.heroLevel}</span><b>LV {hero.level} · {hero.name || text.heroFallback}</b>
          <i><em style={{ width: `${hero.xp % 100}%` }} /></i>
          <small>{hero.xp % 100}/100 XP</small>
        </article>
        <article className="learning-progress-card accuracy">
          <span>{text.accuracy}</span><b>{progress.typingAttempts ? `${accuracy}%` : "—"}</b>
          <i><em style={{ width: `${accuracy}%` }} /></i>
          <small>{progress.typingAttempts ? `${progress.typingCorrect}/${progress.typingAttempts} ${progress.language === "mn" ? "зөв товч" : "correct keys"}` : text.accuracyEmpty}</small>
        </article>
      </div>

      <div className="learning-stepper" aria-label={text.lessonSteps}>
        {[text.introStep, text.keyboardStep, text.codeStep].map((step, index) => (
          <div className={progress.firstLessonStep >= index + 1 || (index === 0 && progress.firstLessonStep === 0) ? "active" : ""} key={step}>
            <i>{index + 1}</i><span>{step}</span>
          </div>
        ))}
      </div>

      {progress.firstLessonStep === 0 && <div className="learning-intro-grid">
        <article className="learning-explain-card">
          <span className="learning-card-index">{text.codeLessonLabel}</span>
          <h2>{text.whatIsCode}</h2>
          <p>{text.whatIsCodeText}</p>
          <p className="learning-language-definition">{text.languageDefinition}</p>
          <h3 className="learning-breakdown-title">{text.explainTitle}</h3>
          <div className="learning-code-example" aria-label={targetCode}>
            <code><b>attack</b><i>(</i><em>20</em><i>)</i><strong>;</strong></code>
            <span>{text.commandMeaning}</span><span>{text.amountMeaning}</span><span>{text.endMeaning}</span>
          </div>
        </article>
        <article className="learning-mission-card">
          <div className={`learning-demo-hero ${performed ? "performed" : ""}`} aria-hidden="true">{heroArt}</div>
          <div className="learning-mission-copy">
            <span className="learning-card-index">{text.firstQuestLabel}</span>
            <h2>{text.commandTitle}</h2>
            <p>{text.commandText}</p>
            <button type="button" className="studio-primary" onClick={() => updateProgress({ firstLessonStep: 1 })}>
              {text.keyboardAction} →
            </button>
          </div>
        </article>
      </div>}

      {progress.firstLessonStep === 1 && <div className="learning-keyboard-panel">
        <header><div><span className="learning-card-index">{text.keyboardEyebrow}</span><h2>{text.keyboardTitle}</h2><p>{text.keyboardText}</p></div><b>{typed.length}/{targetCode.length}</b></header>
        <div className="learning-type-target">
          <span>{text.typeLabel}</span>
          <code>{Array.from(targetCode).map((character, index) => (
            <i className={typed[index] === character ? "typed" : index === nextIndex ? "current" : ""} key={`${character}-${index}`}>{character === " " ? "␠" : character}</i>
          ))}</code>
          <label htmlFor="learning-typing-input">{text.tapKeyboard}</label>
          <input
            id="learning-typing-input"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={text.typeLabel}
            value={typed}
            onChange={(event) => recordInput(event.target.value)}
          />
          <p className={feedback === text.incorrect ? "error" : "success"} role="status">{feedback || `${text.nextKey}: ${nextCharacter ? keyLabel(nextCharacter) : "✓"}${nextCharacter ? ` · ${progress.language === "mn" ? "хуруу" : "finger"}: ${recommendedFinger(nextCharacter, progress.language)}` : ""}`}</p>
        </div>
        <div className="learning-keyboard" role="group" aria-label={text.keyboardAria}>
          {keyboardRows.map((row, rowIndex) => <div className={`learning-key-row row-${rowIndex}`} key={rowIndex}>
            {row.map((key) => {
              const isAction = key.length > 1;
              const expected = key === nextCharacter || (key === "Backspace" && false);
              return <button
                type="button"
                key={key}
                className={`${isAction ? "action-key" : ""} ${expected ? "expected" : ""}`}
                onClick={() => pressVirtualKey(key === "Space" ? "Space" : key)}
                aria-label={key === nextCharacter ? `${keyLabel(key)}, next key` : key}
              >{key === " " ? "SPACE" : key}</button>;
            })}
          </div>)}
          <div className="learning-symbol-row" role="group" aria-label={text.symbolsAria}>
            {symbolKeys.map((key) => <button type="button" className={key === nextCharacter ? "expected" : ""} key={key} onClick={() => pressVirtualKey(key)}>{key}</button>)}
          </div>
          <small>{text.keyHelp}</small>
        </div>
        <footer className="learning-actions">
          <button type="button" onClick={() => updateProgress({ firstLessonStep: 0 })}>← {text.back}</button>
          <button type="button" className="studio-primary" disabled={typed !== targetCode} onClick={() => { updateProgress({ firstLessonStep: 2 }); setOutput(""); }}>
            {text.continue} →
          </button>
        </footer>
      </div>}

      {progress.firstLessonStep >= 2 && <div className="learning-run-layout">
        <article className="learning-editor-panel">
          <header><span className="learning-card-index">{text.editorFilename}</span><h2>{completed ? text.successTitle : text.codeTitle}</h2><p>{text.codeText}</p><p className="learning-language-definition">{text.runDefinition}</p></header>
          <label className="learning-code-label" htmlFor="learning-code">{text.editCodeLabel}</label>
          <div className="learning-code-frame">
            <div className="learning-code-gutter" aria-hidden="true">
              {typed.split("\n").map((_, index) => <span className={errorLine === index + 1 ? "error-line" : ""} key={index}>{index + 1}</span>)}
            </div>
            <textarea id="learning-code" value={typed} onChange={(event) => { updateProgress({ typedCode: event.target.value.slice(0, 100) }); setOutput(""); setErrorLine(null); setPerformed(false); setResultStats(null); setOpponentHp(50); }} spellCheck={false} aria-label={text.codeEditorAria} rows={Math.max(3, typed.split("\n").length + 1)} className={errorLine ? "has-error" : ""} style={errorLine ? {
              backgroundImage: `linear-gradient(to bottom, transparent 0 ${16 + (errorLine - 1) * 24}px, rgba(152, 49, 56, .22) ${16 + (errorLine - 1) * 24}px ${40 + (errorLine - 1) * 24}px, transparent ${40 + (errorLine - 1) * 24}px)`,
            } : undefined} />
          </div>
          <div className="learning-editor-actions">
            <button type="button" className="studio-primary" onClick={runLessonCode}>{text.run} ▶</button>
            <button type="button" onClick={() => setHintLevel((current) => Math.min(5, current + 1))}>{text.hintButton} {hintLevel > 0 ? `(${hintLevel}/5)` : ""}</button>
          </div>
          {hintLevel > 0 && <div className="learning-hint" role="status"><b>{text.hints[hintLevel - 1]}</b><p>{text.hintTexts[hintLevel - 1]}</p></div>}
          {output && <div className={`learning-output ${performed ? "success" : errorLine ? "error" : ""}`} role="status">
            <b>{performed ? text.successTitle : errorLine ? text.syntaxError : text.output}</b><p>{resultStats ? text.attackResult(resultStats.damage, resultStats.before, resultStats.after) : output}</p>
            {performed && <p>{text.successText}</p>}
            {performed && <small>{text.firstBadgeLabel} · +25 {progress.language === "mn" ? "КОДЫН XP" : "CODING XP"} · +25 {progress.language === "mn" ? "БААТРЫН XP" : "HERO XP"}</small>}
          </div>}
          {progress.firstLessonStep === 3 && !output && <div className="learning-output success"><b>{text.successTitle}</b><p>{text.successText}</p></div>}
          {progress.firstLessonStep === 3 && <div className="learning-completion-actions">
            <p>{text.nextLesson}</p>
            <button type="button" onClick={beginAgain}>{text.practiceAgain}</button>
            <button type="button" className="studio-primary" onClick={onNavigateToCode}>{text.openCodeLab} →</button>
          </div>}
        </article>
        <aside className="learning-live-preview">
          <span className="learning-card-index">{text.commandTitle.toUpperCase()}</span>
          <div className={`learning-demo-hero ${performed ? "performed" : ""}`} aria-hidden="true">{heroArt}</div>
          <div className="learning-preview-vs"><span>{progress.language === "mn" ? "ТАНЫ БААТАР" : "YOUR HERO"}</span><b>VS</b><span>{text.opponentHp}</span></div>
          <div className="learning-opponent-health"><i style={{ width: `${opponentHp * 2}%` }} /></div>
          {output && <p className={performed ? "success" : "error"}>{resultStats ? text.attackResult(resultStats.damage, resultStats.before, resultStats.after) : output}</p>}
        </aside>
      </div>}
    </section>
  );
}
