export type SkillAction =
  | { kind: "attack" | "heavyAttack" | "heal" | "shield" | "burn" | "freeze" | "restoreMana"; amount: number }
  | { kind: "move"; direction: "forward" | "backward" | "left" | "right"; amount: number }
  | { kind: "jump" | "dodge" };

type Condition =
  | { kind: "ifHPBelow"; value: number }
  | { kind: "ifManaLow" | "ifEnemyNear" | "ifEnemyAttacks" };

type Statement =
  | { kind: "action"; action: SkillAction }
  | { kind: "condition"; condition: Condition; body: Statement[] }
  | { kind: "repeat"; count: number; body: Statement[] };
type Token = { value: string; line: number; type: "identifier" | "number" | "string" | "symbol" };

export type SkillProgram = {
  name: string;
  actions: SkillAction[];
  manaCost: number;
  cooldown: number;
  damage: number;
  healing: number;
  shield: number;
  range: number;
  effects: string[];
  movement: Array<{ direction: string; amount: number }>;
  ast: Statement[];
};

export type RuntimeState = {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
  enemyHp: number;
  enemyDefense: number;
  enemyNear: boolean;
  enemyAttacking: boolean;
  position: number;
  enemyBurn?: number;
  enemyFreeze?: number;
  dodgeNext?: boolean;
  criticalPending?: boolean;
  lane?: number;
};

export type RuntimeResult = { state: RuntimeState; log: string[]; animations: string[] };

const MAX_SOURCE_LENGTH = 4000;
const MAX_TOKENS = 512;
const MAX_ACTIONS = 24;
const MAX_NESTING = 6;

const numericCommands = new Set(["attack", "heavyAttack", "heal", "shield", "burn", "freeze", "restoreMana"]);
const conditions = new Set(["ifHPBelow", "ifManaLow", "ifEnemyNear", "ifEnemyAttacks"]);
const costs: Record<string, number> = {
  attack: 6,
  heavyAttack: 14,
  heal: 10,
  shield: 8,
  jump: 4,
  dodge: 5,
  burn: 8,
  freeze: 8,
  restoreMana: 0,
  move: 2,
};

export class CodexCodeError extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(`Line ${line}: ${message}`);
    this.name = "CodexCodeError";
    this.line = line;
  }
}

function tokenize(source: string): Token[] {
  if (source.length > MAX_SOURCE_LENGTH) throw new CodexCodeError("Code exceeds the 4,000 character limit.", 1);
  const tokens: Token[] = [];
  let index = 0;
  let line = 1;
  const pattern = /\s+|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(?:\d+(?:\.\d+)?)|[A-Za-z_]\w*|[(){}=,;]/y;
  while (index < source.length) {
    pattern.lastIndex = index;
    const match = pattern.exec(source);
    if (!match) throw new CodexCodeError(`Unsupported character "${source[index]}". Only CODEX commands are allowed.`, line);
    const value = match[0];
    index = pattern.lastIndex;
    if (value.startsWith("//")) continue;
    line += (value.match(/\n/g) ?? []).length;
    if (/^\s+$/.test(value)) continue;
    const type: Token["type"] = /^[A-Za-z_]/.test(value)
      ? "identifier"
      : /^\d/.test(value)
        ? "number"
        : /^["']/.test(value)
          ? "string"
          : "symbol";
    tokens.push({ value, line, type });
    if (tokens.length > MAX_TOKENS) throw new CodexCodeError("Code has too many tokens.", line);
  }
  return tokens;
}

class Parser {
  private index = 0;
  private actionCount = 0;
  private readonly tokens: Token[];
  private readonly variables = new Map<string, number>();
  name = "CODEX Script";

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): Statement[] {
    const statements = this.block(false, 0);
    if (this.index < this.tokens.length) this.fail("Unexpected token.");
    if (this.actionCount === 0) this.fail("Add at least one approved action.");
    return statements;
  }

  private block(nested: boolean, depth: number): Statement[] {
    if (depth > MAX_NESTING) this.fail(`Conditional nesting is limited to ${MAX_NESTING} levels.`);
    const statements: Statement[] = [];
    if (nested) this.expect("{");
    while (this.index < this.tokens.length && (!nested || this.peek()?.value !== "}")) {
      const token = this.peek();
      if (!token) break;
      if (token.type !== "identifier") this.fail("Expected a CODEX command.");
      if (token.value === "let" || token.value === "const") {
        this.index++;
        const name = this.take();
        if (name.type !== "identifier" || this.variables.has(name.value) || this.isReserved(name.value)) {
          this.fail("Use a new, non-command name for each local number variable.");
        }
        this.expect("=");
        const value = this.number(0, 100);
        this.variables.set(name.value, value);
        this.expect(";");
        continue;
      }
      if (token.value === "skill") {
        this.index++;
        this.expect("(");
        const name = this.take();
        if (name?.type !== "string") this.fail('Skill name must be a quoted string, for example skill("Silver Flame");');
        this.name = name.value.slice(1, -1).trim().slice(0, 40) || "Unnamed Skill";
        this.expect(")");
        this.optionalSemicolon();
        continue;
      }
      if (conditions.has(token.value)) {
        const condition = this.readCondition();
        statements.push({ kind: "condition", condition, body: this.block(true, depth + 1) });
        this.optionalSemicolon();
        continue;
      }
      if (token.value === "repeat") {
        this.index++;
        this.expect("(");
        const count = this.number(1, 5);
        if (!Number.isInteger(count)) this.fail("repeat() must use a whole number from 1 to 5.");
        this.expect(")");
        const body = this.block(true, depth + 1);
        const extraActions = (count - 1) * this.countActions(body);
        this.actionCount += extraActions;
        if (this.actionCount > MAX_ACTIONS) this.fail(`A skill may contain at most ${MAX_ACTIONS} expanded actions.`);
        statements.push({ kind: "repeat", count, body });
        this.optionalSemicolon();
        continue;
      }
      statements.push({ kind: "action", action: this.readAction() });
      this.actionCount++;
      if (this.actionCount > MAX_ACTIONS) this.fail(`A skill may contain at most ${MAX_ACTIONS} actions.`);
      this.expect(";");
    }
    if (nested) this.expect("}");
    return statements;
  }

  private readCondition(): Condition {
    const command = this.take();
    this.expect("(");
    if (command.value === "ifHPBelow") {
      const value = this.number(1, 100);
      this.expect(")");
      return { kind: "ifHPBelow", value };
    }
    if (command.value === "ifEnemyNear") {
      const value = this.string();
      if (value !== "attack") this.fail('ifEnemyNear only accepts "attack".');
      this.expect(")");
      return { kind: "ifEnemyNear" };
    }
    this.expect(")");
    return { kind: command.value as "ifManaLow" | "ifEnemyAttacks" };
  }

  private readAction(): SkillAction {
    const command = this.take();
    this.expect("(");
    let action: SkillAction;
    if (numericCommands.has(command.value)) {
      const amount = this.number(1, command.value === "burn" || command.value === "freeze" ? 3 : 100);
      if ((command.value === "burn" || command.value === "freeze") && !Number.isInteger(amount)) this.fail("Status duration must be a whole number.");
      action = { kind: command.value as "attack" | "heavyAttack" | "heal" | "shield" | "burn" | "freeze" | "restoreMana", amount };
      this.expect(")");
    } else if (command.value === "defend") {
      this.expect(")");
      action = { kind: "shield", amount: 15 };
    } else if (command.value === "move") {
      const direction = this.string();
      if (!["forward", "backward", "left", "right"].includes(direction)) this.fail('Direction must be "forward", "backward", "left", or "right".');
      this.expect(",");
      const amount = this.number(1, 4);
      if (!Number.isInteger(amount)) this.fail("Movement distance must be a whole number from 1 to 4.");
      this.expect(")");
      action = { kind: "move", direction: direction as "forward" | "backward" | "left" | "right", amount };
    } else if (command.value === "jump" || command.value === "dodge") {
      this.expect(")");
      action = { kind: command.value };
    } else {
      this.fail(`Unknown command "${command.value}".`);
    }
    return action;
  }

  private number(min: number, max: number): number {
    const token = this.take();
    const value = token.type === "number" ? Number(token.value) : token.type === "identifier" ? this.variables.get(token.value) : undefined;
    if (value === undefined) this.fail("Expected a number or a declared local number variable.");
    if (!Number.isFinite(value) || value < min || value > max) this.fail(`Number must be between ${min} and ${max}.`);
    return value;
  }

  private countActions(statements: Statement[]): number {
    return statements.reduce((total, statement) => {
      if (statement.kind === "action") return total + 1;
      const nested = this.countActions(statement.body);
      return total + (statement.kind === "repeat" ? nested * statement.count : nested);
    }, 0);
  }

  private isReserved(name: string) {
    return numericCommands.has(name) || conditions.has(name) || ["skill", "move", "jump", "dodge", "repeat", "let", "const", "defend"].includes(name);
  }

  private string(): string {
    const token = this.take();
    if (token.type !== "string") this.fail("Expected a quoted string.");
    return token.value.slice(1, -1);
  }

  private expect(value: string) {
    const token = this.take();
    if (token.value !== value) this.fail(`Expected "${value}".`);
  }

  private optionalSemicolon() {
    if (this.peek()?.value === ";") this.index++;
  }

  private take(): Token {
    const token = this.tokens[this.index++];
    if (!token) this.fail("Unexpected end of code.");
    return token;
  }

  private peek() {
    return this.tokens[this.index];
  }

  private fail(message: string): never {
    throw new CodexCodeError(message, this.peek()?.line ?? this.tokens.at(-1)?.line ?? 1);
  }
}

function flatten(statements: Statement[]): SkillAction[] {
  return statements.flatMap((statement) => {
    if (statement.kind === "action") return [statement.action];
    if (statement.kind === "repeat") return Array.from({ length: statement.count }, () => flatten(statement.body)).flat();
    return flatten(statement.body);
  });
}

export function compileSkill(source: string): SkillProgram {
  const parser = new Parser(tokenize(source));
  const ast = parser.parse();
  const actions = flatten(ast);
  let damage = 0;
  let healing = 0;
  let shield = 0;
  let manaCost = 0;
  const effects = new Set<string>();
  const movement: SkillProgram["movement"] = [];
  for (const action of actions) {
    manaCost += costs[action.kind] ?? 0;
    if (action.kind === "attack") damage += action.amount;
    if (action.kind === "heavyAttack") damage += action.amount;
    if (action.kind === "heal") healing += action.amount;
    if (action.kind === "shield") shield += action.amount;
    if (action.kind === "burn" || action.kind === "freeze") effects.add(action.kind);
    if (action.kind === "move") movement.push({ direction: action.direction, amount: action.amount });
    if (action.kind === "jump" || action.kind === "dodge") effects.add(action.kind);
  }
  return {
    name: parser.name,
    actions,
    manaCost,
    cooldown: Math.max(1, Math.ceil(actions.length / 3)),
    damage,
    healing,
    shield,
    range: actions.some((action) => action.kind === "burn" || action.kind === "freeze")
      ? 3
      : actions.some((action) => action.kind === "attack")
        ? 2
        : 1,
    effects: [...effects],
    movement,
    ast,
  };
}

function conditionMatches(condition: Condition, state: RuntimeState) {
  switch (condition.kind) {
    case "ifHPBelow":
      return (state.hp / state.maxHp) * 100 < condition.value;
    case "ifManaLow":
      return state.mana < 20;
    case "ifEnemyNear":
      return state.enemyNear;
    case "ifEnemyAttacks":
      return state.enemyAttacking;
  }
}

export function executeSkill(program: SkillProgram, initialState: RuntimeState): RuntimeResult {
  const state = { ...initialState };
  const log: string[] = [];
  const animations: string[] = [];
  let spent = 0;
  let stopped = false;

  const run = (statements: Statement[]) => {
    for (const statement of statements) {
      if (stopped) return false;
      if (statement.kind === "repeat") {
        for (let iteration = 0; iteration < statement.count; iteration++) {
          run(statement.body);
          if (stopped) return false;
        }
        continue;
      }
      if (statement.kind === "condition") {
        if (conditionMatches(statement.condition, state)) run(statement.body);
        if (stopped) return false;
        continue;
      }
      const action = statement.action;
      const cost = costs[action.kind] ?? 0;
      if (spent + cost > initialState.mana) {
        log.push("Mana ran out; remaining commands were skipped.");
        stopped = true;
        return false;
      }
      spent += cost;
      state.mana = Math.max(0, state.mana - cost);
      if (action.kind === "attack" || action.kind === "heavyAttack") {
        const range = action.kind === "heavyAttack" ? 1 : 2;
        if (state.position > range) {
          log.push(`${action.kind === "heavyAttack" ? "Heavy attack" : "Attack"} missed: move closer first.`);
          animations.push("miss");
          continue;
        }
        const baseDamage = action.kind === "heavyAttack" ? Math.round(action.amount * 1.15) : action.amount;
        const critical = state.criticalPending === true;
        const dealt = Math.max(1, Math.round(baseDamage * (critical ? 1.5 : 1)) - Math.round(initialState.enemyDefense * 0.35));
        state.enemyHp = Math.max(0, state.enemyHp - dealt);
        if (critical) state.criticalPending = false;
        log.push(`${critical ? "Critical " : ""}${action.kind === "heavyAttack" ? "heavy attack" : "attack"} dealt ${dealt} damage.`);
        animations.push(action.kind);
      } else if (action.kind === "heal") {
        const amount = Math.min(action.amount, state.maxHp - state.hp);
        state.hp += amount;
        log.push(`Healed ${amount} HP.`);
        animations.push("heal");
      } else if (action.kind === "shield") {
        const gained = Math.min(action.amount, 100 - state.shield);
        state.shield += gained;
        log.push(`Shield gained ${gained}.`);
        animations.push("shield");
      } else if (action.kind === "burn" || action.kind === "freeze") {
        if (state.position > 3) {
          log.push(`${action.kind === "burn" ? "Burn" : "Freeze"} missed: move closer first.`);
          animations.push("miss");
          continue;
        }
        if (action.kind === "burn") state.enemyBurn = action.amount;
        else state.enemyFreeze = action.amount;
        log.push(`${action.kind === "burn" ? "Burn" : "Freeze"} applied for ${action.amount} turns.`);
        animations.push(action.kind);
      } else if (action.kind === "restoreMana") {
        const restored = Math.min(action.amount, state.maxMana - state.mana);
        state.mana += restored;
        log.push(`Restored ${restored} mana.`);
        animations.push("restoreMana");
      } else if (action.kind === "move") {
        if (action.direction === "forward") state.position = Math.max(0, state.position - action.amount);
        if (action.direction === "backward") state.position = Math.min(10, state.position + action.amount);
        if (action.direction === "left") state.lane = Math.max(-4, (state.lane ?? 0) - action.amount);
        if (action.direction === "right") state.lane = Math.min(4, (state.lane ?? 0) + action.amount);
        state.enemyNear = state.position <= 2;
        log.push(`Moved ${action.direction} ${action.amount} step${action.amount === 1 ? "" : "s"} (position ${state.position}, lane ${state.lane ?? 0}).`);
        animations.push("move");
      } else {
        if (action.kind === "dodge") state.dodgeNext = true;
        log.push(action.kind === "jump" ? "Jumped." : "Dodged; the next incoming hit will be avoided.");
        animations.push(action.kind);
      }
      if (state.enemyHp <= 0) {
        log.push("The opponent is defeated.");
        stopped = true;
        return false;
      }
    }
    return true;
  };

  run(program.ast);
  return { state, log, animations };
}
