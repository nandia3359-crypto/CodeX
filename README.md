# CodeX

**Create your hero. Code your power. Fight with code.**

CODEX is a programming-based fantasy RPG built on the existing Next.js application. Players can keep original hero artwork, write a restricted skill language, preview movement and AI rules, complete code quests, save abilities, and fight a turn-based local challenger or their selected champion.

## Ажиллуулах

```bash
npm install
npm run dev
```

Хөтөч дээр `http://localhost:3000` хаягаар нэвтрэнэ.

## Техник

- Next.js 16 + React 19
- TypeScript
- CSS
- MediaPipe Tasks Vision for browser-side character/background segmentation
- IndexedDB for local hero, image, skill, quest, XP, and battle saves
- A hand-written parser/interpreter for approved CODEX skill commands; player code is never passed to `eval` or `new Function`

## Hero image editor

Hero Lab keeps the uploaded image as the original source and stores image cutouts, camera/background settings, and presets separately in IndexedDB. Its background-removal action downloads the MediaPipe runtime and segmentation model from their public CDNs on first use; the image itself is segmented in the browser. Review model results—especially on anime artwork—and use Restore/Erase brush correction where needed. If those model downloads are blocked, removal reports an error and the original remains available.

The editor also includes non-destructive zoom, proportional scale, positioning, camera previews, backgrounds, lighting/color filters, effects, undo/redo, and PNG export. Color filters apply to the whole artwork rather than selectively recoloring hair, eyes, or clothes. Single-image motion previews move the still image as a whole; they do not invent alternate poses.

## CODEX command language

```text
skill("Silver Flame");
move("forward", 2);
jump();
attack(40);
burn(2);
```

Supported commands include `attack`, `heavyAttack`, `heal`, `shield`, `defend`, `move`, `jump`, `dodge`, `burn`, `freeze`, and `restoreMana`. Numeric `let`/`const` variables, `repeat(1..5)` blocks, and condition blocks (`ifHPBelow`, `ifManaLow`, `ifEnemyNear`, `ifEnemyAttacks`) are supported. Execution is capped at 24 expanded actions; arbitrary JavaScript, unbounded loops, property access, and browser APIs are rejected.

## Beginner's first coding lesson

Choose **LEARN TO CODE** to open the Mongolian-first introduction. The guided lesson explains what code is, teaches a short command on an interactive QWERTY keyboard, and then runs the learner's edited command through the same restricted CODEX parser and battle interpreter used by the game. Syntax errors include a line number and an incremental hint system avoids revealing the full answer immediately. English lesson text is available with the language toggle.

Keyboard practice accuracy, lesson completion, coding mastery XP, and hero XP are stored separately in the browser's IndexedDB save. Completing the first lesson awards each XP track once; replaying it remains available without repeating the reward.

## Save and backend scope

The current project had no database, account system, or server storage configured. Game saves—including image data—are therefore stored in the current browser's IndexedDB. They survive refreshes in that browser, but do not sync between devices or provide account recovery. Battles currently run locally; online PvP and shared leaderboards need a configured backend and are not represented as working features.
