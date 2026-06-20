// ─────────────────────────────────────────────────────────────────────────────
//  Java Subset Interpreter
//  Supports: primitives, arrays, ArrayList, Stack, Queue/LinkedList,
//            for/while/do-while/for-each, if/else, break/continue/return,
//            System.out.println, Math.*, Arrays.*, String methods
// ─────────────────────────────────────────────────────────────────────────────

// ─── Token ────────────────────────────────────────────────────────────────────

export interface Token {
  type: string;
  value: string;
  line: number;
}

const KW: Record<string, string> = {
  int: 'INT', long: 'LONG', double: 'DOUBLE', float: 'FLOAT', boolean: 'BOOLEAN',
  char: 'CHAR', byte: 'BYTE', short: 'SHORT', void: 'VOID', String: 'STRING_T',
  if: 'IF', else: 'ELSE', while: 'WHILE', for: 'FOR', do: 'DO',
  return: 'RETURN', break: 'BREAK', continue: 'CONTINUE', new: 'NEW',
  true: 'TRUE', false: 'FALSE', null: 'NULL',
  public: 'PUBLIC', private: 'PRIVATE', protected: 'PROTECTED',
  static: 'STATIC', final: 'FINAL', class: 'CLASS', abstract: 'ABSTRACT',
  import: 'IMPORT', package: 'PACKAGE', this: 'THIS', super: 'SUPER',
  try: 'TRY', catch: 'CATCH', finally: 'FINALLY', throw: 'THROW', throws: 'THROWS',
  switch: 'SWITCH', case: 'CASE', default: 'DEFAULT',
  instanceof: 'INSTANCEOF', extends: 'EXTENDS', implements: 'IMPLEMENTS',
  interface: 'INTERFACE',
};

export function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0, line = 1;

  while (i < src.length) {
    const c = src[i];

    if (c === '\n') { line++; i++; continue; }
    if (/[ \t\r]/.test(c)) { i++; continue; }

    // Single-line comment
    if (src[i] === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    // Multi-line comment
    if (src[i] === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }

    // String literal
    if (c === '"') {
      let s = '"'; i++;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\') { s += src[i] + (src[i + 1] ?? ''); i += 2; }
        else { if (src[i] === '\n') line++; s += src[i]; i++; }
      }
      s += '"'; i++;
      tokens.push({ type: 'STRING_LIT', value: s, line });
      continue;
    }

    // Char literal
    if (c === "'") {
      let s = "'"; i++;
      if (src[i] === '\\') { s += src[i] + (src[i + 1] ?? ''); i += 2; }
      else { s += src[i]; i++; }
      s += "'"; i++;
      tokens.push({ type: 'CHAR_LIT', value: s, line });
      continue;
    }

    // Number
    if (/[0-9]/.test(c) || (c === '-' && /[0-9]/.test(src[i + 1] ?? '') && tokens.length && !['INT_LIT', 'LONG_LIT', 'DOUBLE_LIT', 'IDENT', ')', ']', 'RPAREN', 'RBRACKET', 'TRUE', 'FALSE', 'NULL'].includes(tokens[tokens.length - 1].type))) {
      let num = '';
      if (c === '-') { num += '-'; i++; }
      while (i < src.length && /[0-9._xXbBa-fA-F]/.test(src[i])) { num += src[i]; i++; }
      if (src[i] === 'L' || src[i] === 'l') { i++; tokens.push({ type: 'LONG_LIT', value: num, line }); }
      else if (src[i] === 'f' || src[i] === 'F') { i++; tokens.push({ type: 'DOUBLE_LIT', value: num, line }); }
      else if (num.includes('.')) tokens.push({ type: 'DOUBLE_LIT', value: num, line });
      else tokens.push({ type: 'INT_LIT', value: num, line });
      continue;
    }

    // Identifier / keyword
    if (/[a-zA-Z_$]/.test(c)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_$]/.test(src[i])) { id += src[i]; i++; }
      const kw = KW[id];
      tokens.push({ type: kw ?? 'IDENT', value: id, line });
      continue;
    }

    // Operators (longest match first)
    const ops3: Record<string, string> = { '>>>': 'UNSIGNED_RS', '...': 'ELLIPSIS' };
    const ops2: Record<string, string> = {
      '++': 'INC', '--': 'DEC',
      '+=': 'PLUS_EQ', '-=': 'MINUS_EQ', '*=': 'STAR_EQ', '/=': 'SLASH_EQ', '%=': 'PCT_EQ',
      '==': 'EQ_EQ', '!=': 'NEQ', '<=': 'LTE', '>=': 'GTE',
      '&&': 'AND', '||': 'OR', '<<': 'SHL', '>>': 'SHR',
      '&=': 'AND_EQ', '|=': 'OR_EQ', '^=': 'XOR_EQ', '->': 'ARROW', '::': 'DCOLON',
    };
    const ops1: Record<string, string> = {
      '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '%': 'PCT',
      '=': 'EQ', '!': 'BANG', '<': 'LT', '>': 'GT',
      '(': 'LPAREN', ')': 'RPAREN', '{': 'LBRACE', '}': 'RBRACE',
      '[': 'LBRACKET', ']': 'RBRACKET',
      ';': 'SEMI', ',': 'COMMA', '.': 'DOT', '?': 'QUESTION', ':': 'COLON',
      '&': 'AMP', '|': 'PIPE', '^': 'XOR', '~': 'TILDE', '@': 'AT',
    };

    const s3 = src.slice(i, i + 3);
    const s2 = src.slice(i, i + 2);
    if (ops3[s3]) { tokens.push({ type: ops3[s3], value: s3, line }); i += 3; continue; }
    if (ops2[s2]) { tokens.push({ type: ops2[s2], value: s2, line }); i += 2; continue; }
    if (ops1[c]) { tokens.push({ type: ops1[c], value: c, line }); i++; continue; }

    // Unknown char — skip
    i++;
  }
  tokens.push({ type: 'EOF', value: '', line });
  return tokens;
}

// ─── AST ─────────────────────────────────────────────────────────────────────

export type ASTNode =
  | Program | ClassDecl | MethodDecl | FieldDecl
  | BlockStmt | VarDeclStmt | ExprStmt | IfStmt | WhileStmt | DoWhileStmt
  | ForStmt | ForEachStmt | ReturnStmt | BreakStmt | ContinueStmt | SwitchStmt
  | AssignExpr | BinaryExpr | UnaryExpr | PostfixExpr | TernaryExpr
  | CallExpr | MethodCallExpr | IndexExpr | FieldAccessExpr | NewArrayExpr
  | NewObjectExpr | ArrayInitExpr | LiteralExpr | IdentExpr | CastExpr;

interface NodeBase { line: number }

export interface Program extends NodeBase { kind: 'Program'; body: ASTNode[] }
export interface ClassDecl extends NodeBase { kind: 'ClassDecl'; name: string; members: ASTNode[] }
export interface MethodDecl extends NodeBase { kind: 'MethodDecl'; name: string; returnType: string; params: Param[]; body: BlockStmt }
export interface FieldDecl extends NodeBase { kind: 'FieldDecl'; varType: string; name: string; init?: ASTNode }
interface Param { name: string; paramType: string; isArray: boolean }

export interface BlockStmt extends NodeBase { kind: 'BlockStmt'; stmts: ASTNode[] }
export interface VarDeclStmt extends NodeBase { kind: 'VarDeclStmt'; varType: string; isArray: boolean; dims: number; decls: { name: string; init?: ASTNode }[] }
export interface ExprStmt extends NodeBase { kind: 'ExprStmt'; expr: ASTNode }
export interface IfStmt extends NodeBase { kind: 'IfStmt'; cond: ASTNode; then: ASTNode; else_?: ASTNode }
export interface WhileStmt extends NodeBase { kind: 'WhileStmt'; cond: ASTNode; body: ASTNode }
export interface DoWhileStmt extends NodeBase { kind: 'DoWhileStmt'; cond: ASTNode; body: ASTNode }
export interface ForStmt extends NodeBase { kind: 'ForStmt'; init?: ASTNode; cond?: ASTNode; update?: ASTNode[]; body: ASTNode }
export interface ForEachStmt extends NodeBase { kind: 'ForEachStmt'; varType: string; varName: string; iterable: ASTNode; body: ASTNode }
export interface ReturnStmt extends NodeBase { kind: 'ReturnStmt'; value?: ASTNode }
export interface BreakStmt extends NodeBase { kind: 'BreakStmt' }
export interface ContinueStmt extends NodeBase { kind: 'ContinueStmt' }
export interface SwitchStmt extends NodeBase { kind: 'SwitchStmt'; expr: ASTNode; cases: SwitchCase[] }
interface SwitchCase { value?: ASTNode; stmts: ASTNode[]; line: number }

export interface AssignExpr extends NodeBase { kind: 'AssignExpr'; op: string; target: ASTNode; value: ASTNode }
export interface BinaryExpr extends NodeBase { kind: 'BinaryExpr'; op: string; left: ASTNode; right: ASTNode }
export interface UnaryExpr extends NodeBase { kind: 'UnaryExpr'; op: string; operand: ASTNode; prefix: boolean }
export interface PostfixExpr extends NodeBase { kind: 'PostfixExpr'; op: string; operand: ASTNode }
export interface TernaryExpr extends NodeBase { kind: 'TernaryExpr'; cond: ASTNode; then: ASTNode; else_: ASTNode }
export interface CallExpr extends NodeBase { kind: 'CallExpr'; callee: ASTNode; args: ASTNode[] }
export interface MethodCallExpr extends NodeBase { kind: 'MethodCallExpr'; obj: ASTNode; method: string; args: ASTNode[] }
export interface IndexExpr extends NodeBase { kind: 'IndexExpr'; obj: ASTNode; index: ASTNode }
export interface FieldAccessExpr extends NodeBase { kind: 'FieldAccessExpr'; obj: ASTNode; field: string }
export interface NewArrayExpr extends NodeBase { kind: 'NewArrayExpr'; elemType: string; size: ASTNode }
export interface NewObjectExpr extends NodeBase { kind: 'NewObjectExpr'; className: string; args: ASTNode[] }
export interface ArrayInitExpr extends NodeBase { kind: 'ArrayInitExpr'; elements: ASTNode[] }
export interface LiteralExpr extends NodeBase { kind: 'LiteralExpr'; value: unknown; litType: string }
export interface IdentExpr extends NodeBase { kind: 'IdentExpr'; name: string }
export interface CastExpr extends NodeBase { kind: 'CastExpr'; castType: string; expr: ASTNode }

// ─── Parser ───────────────────────────────────────────────────────────────────

const TYPE_TOKENS = new Set(['INT', 'LONG', 'DOUBLE', 'FLOAT', 'BOOLEAN', 'CHAR', 'BYTE', 'SHORT', 'VOID', 'STRING_T']);
const MODIFIER_TOKENS = new Set(['PUBLIC', 'PRIVATE', 'PROTECTED', 'STATIC', 'FINAL', 'ABSTRACT']);

export class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token { return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]; }
  private advance(): Token { return this.tokens[this.pos++]; }
  private check(type: string): boolean { return this.peek().type === type; }
  private match(...types: string[]): Token | null {
    for (const t of types) if (this.check(t)) return this.advance();
    return null;
  }
  private expect(type: string): Token {
    if (!this.check(type)) {
      // Try to recover
      return { type, value: '', line: this.peek().line };
    }
    return this.advance();
  }

  parse(): Program {
    const body: ASTNode[] = [];
    const line = this.peek().line;
    while (!this.check('EOF')) {
      try {
        const node = this.parseTopLevel();
        if (node) body.push(node);
      } catch {
        // Skip to next ; or } for error recovery
        while (!this.check('EOF') && !this.check('SEMI') && !this.check('RBRACE')) this.advance();
        this.match('SEMI');
      }
    }
    return { kind: 'Program', body, line };
  }

  private parseTopLevel(): ASTNode | null {
    // Skip package/import
    if (this.match('IMPORT', 'PACKAGE')) {
      while (!this.check('SEMI') && !this.check('EOF')) this.advance();
      this.match('SEMI');
      return null;
    }
    // Skip annotations
    while (this.check('AT')) {
      this.advance();
      while (!this.check('SEMI') && !this.check('LBRACE') && !this.check('EOF') && !TYPE_TOKENS.has(this.peek().type) && !MODIFIER_TOKENS.has(this.peek().type) && !this.check('CLASS') && !this.check('IDENT')) this.advance();
    }
    // Skip modifiers
    while (MODIFIER_TOKENS.has(this.peek().type)) this.advance();

    if (this.check('CLASS') || this.check('INTERFACE')) return this.parseClass();

    // Could be a field or method at top level
    const saved = this.pos;
    if (TYPE_TOKENS.has(this.peek().type) || this.check('IDENT')) {
      const type = this.parseTypeName();
      const name = this.check('IDENT') ? this.advance().value : '_';
      if (this.check('LPAREN') && name !== '_') {
        return this.parseMethodLike(type, name);
      }
    }
    this.pos = saved;
    return this.parseStatement();
  }

  private parseClass(): ClassDecl {
    const line = this.peek().line;
    this.advance(); // class/interface
    const name = this.check('IDENT') ? this.advance().value : 'Unknown';
    // Skip extends/implements
    while (!this.check('LBRACE') && !this.check('EOF')) this.advance();
    this.expect('LBRACE');
    const members: ASTNode[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      try {
        // Skip modifiers + annotations
        while (this.check('AT')) { this.advance(); while (!this.check('SEMI') && !this.check('LBRACE') && !this.check('EOF') && !TYPE_TOKENS.has(this.peek().type) && !MODIFIER_TOKENS.has(this.peek().type)) this.advance(); }
        while (MODIFIER_TOKENS.has(this.peek().type)) this.advance();
        if (this.check('RBRACE')) break;
        if (this.check('CLASS') || this.check('INTERFACE')) { members.push(this.parseClass()); continue; }
        const member = this.parseClassMember();
        if (member) members.push(member);
      } catch {
        while (!this.check('RBRACE') && !this.check('EOF') && !this.check('SEMI')) this.advance();
        this.match('SEMI');
      }
    }
    this.match('RBRACE');
    return { kind: 'ClassDecl', name, members, line };
  }

  private parseClassMember(): ASTNode | null {
    const line = this.peek().line;
    // Check for constructor: IDENT LPAREN
    if (this.check('IDENT') && this.peek(1).type === 'LPAREN') {
      return this.parseMethodLike('void');
    }
    // Type-based member
    if (TYPE_TOKENS.has(this.peek().type) || this.check('IDENT')) {
      const type = this.parseTypeName();
      const name = this.check('IDENT') ? this.advance().value : '_';

      if (this.check('LPAREN')) {
        return this.parseMethodLike(type, name);
      }
      // Field declaration
      let init: ASTNode | undefined;
      if (this.match('EQ')) init = this.parseExpr();
      this.match('SEMI');
      return { kind: 'FieldDecl', varType: type, name, init, line };
    }
    // Skip unknown
    this.advance();
    return null;
  }

  private parseMethodLike(returnType: string, name?: string): MethodDecl {
    const line = this.peek().line;
    const methodName = name ?? (this.check('IDENT') ? this.advance().value : 'unknown');
    this.expect('LPAREN');
    const params: Param[] = [];
    while (!this.check('RPAREN') && !this.check('EOF')) {
      // Skip annotations
      while (this.check('AT')) { this.advance(); if (this.check('IDENT')) this.advance(); }
      // final
      this.match('FINAL');
      const ptype = this.parseTypeName();
      const isArray = !!(this.match('LBRACKET') && this.match('RBRACKET'));
      const pname = this.check('IDENT') ? this.advance().value : '_';
      params.push({ name: pname, paramType: ptype, isArray });
      this.match('COMMA');
    }
    this.expect('RPAREN');
    // throws clause
    if (this.match('THROWS')) { while (!this.check('LBRACE') && !this.check('EOF')) this.advance(); }
    // Abstract or interface method
    if (this.match('SEMI')) {
      return { kind: 'MethodDecl', name: methodName, returnType, params, body: { kind: 'BlockStmt', stmts: [], line }, line };
    }
    const body = this.parseBlock();
    return { kind: 'MethodDecl', name: methodName, returnType, params, body, line };
  }

  private parseTypeName(): string {
    let name = this.peek().value;
    if (TYPE_TOKENS.has(this.peek().type) || this.check('IDENT')) this.advance();
    // Generic: List<Integer>
    if (this.check('LT')) {
      let depth = 0;
      let gen = '<';
      while (!this.check('EOF')) {
        const t = this.advance();
        gen += t.value;
        if (t.type === 'LT') depth++;
        else if (t.type === 'GT') { depth--; if (depth <= 0) break; }
        else if (t.value === '>>' ) { depth -= 2; gen += '>'; if (depth <= 0) break; }
      }
      name += gen;
    }
    // Array brackets in type
    while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') {
      this.advance(); this.advance(); name += '[]';
    }
    return name;
  }

  private parseBlock(): BlockStmt {
    const line = this.peek().line;
    this.expect('LBRACE');
    const stmts: ASTNode[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      try {
        const s = this.parseStatement();
        if (s) stmts.push(s);
      } catch {
        while (!this.check('RBRACE') && !this.check('EOF') && !this.check('SEMI')) this.advance();
        this.match('SEMI');
      }
    }
    this.expect('RBRACE');
    return { kind: 'BlockStmt', stmts, line };
  }

  private parseStatement(): ASTNode | null {
    const line = this.peek().line;

    if (this.check('LBRACE')) return this.parseBlock();
    if (this.check('IF')) return this.parseIf();
    if (this.check('WHILE')) return this.parseWhile();
    if (this.check('DO')) return this.parseDoWhile();
    if (this.check('FOR')) return this.parseFor();
    if (this.check('RETURN')) { this.advance(); const v = (!this.check('SEMI')) ? this.parseExpr() : undefined; this.match('SEMI'); return { kind: 'ReturnStmt', value: v, line }; }
    if (this.check('BREAK')) { this.advance(); this.match('SEMI'); return { kind: 'BreakStmt', line }; }
    if (this.check('CONTINUE')) { this.advance(); this.match('SEMI'); return { kind: 'ContinueStmt', line }; }
    if (this.check('SWITCH')) return this.parseSwitch();
    if (this.check('SEMI')) { this.advance(); return null; }

    // Skip modifiers for local declarations
    const savedPos = this.pos;
    while (MODIFIER_TOKENS.has(this.peek().type)) this.advance();
    if (MODIFIER_TOKENS.has(this.tokens[savedPos].type) && this.peek().type === 'EOF') return null;

    // Try: type varName (variable declaration)
    if (this.isTypeStart() && this.isVarDecl()) return this.parseVarDecl();

    // Expression statement
    const expr = this.parseExpr();
    this.match('SEMI');
    return { kind: 'ExprStmt', expr, line };
  }

  private isTypeStart(): boolean {
    return TYPE_TOKENS.has(this.peek().type) || (this.check('IDENT') && this.peek(1).type !== 'LPAREN' && this.peek(1).type !== 'DOT' && this.peek(1).type !== 'LBRACKET');
  }

  private isVarDecl(): boolean {
    // Look ahead: type [<...>] [[][]] name [= | ,]
    const saved = this.pos;
    if (TYPE_TOKENS.has(this.peek().type) || this.check('IDENT')) this.advance();
    // generics
    if (this.check('LT')) { let depth = 0; while (!this.check('EOF')) { const t = this.advance(); if (t.type === 'LT') depth++; else if (t.type === 'GT') { depth--; if (depth <= 0) break; } } }
    // array dims
    while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') { this.advance(); this.advance(); }
    const ok = this.check('IDENT');
    this.pos = saved;
    return ok;
  }

  private parseVarDecl(): VarDeclStmt {
    const line = this.peek().line;
    const varType = this.parseTypeName();
    let isArray = false, dims = 0;
    while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') { this.advance(); this.advance(); isArray = true; dims++; }

    const decls: { name: string; init?: ASTNode }[] = [];
    do {
      const name = this.check('IDENT') ? this.advance().value : '_';
      // Extra array dims after name
      while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') { this.advance(); this.advance(); isArray = true; dims++; }
      let init: ASTNode | undefined;
      if (this.match('EQ')) init = this.parseExpr();
      decls.push({ name, init });
    } while (this.match('COMMA'));
    this.match('SEMI');
    return { kind: 'VarDeclStmt', varType, isArray, dims, decls, line };
  }

  private parseIf(): IfStmt {
    const line = this.peek().line;
    this.advance();
    this.expect('LPAREN');
    const cond = this.parseExpr();
    this.expect('RPAREN');
    const then = this.parseStatement()!;
    let else_: ASTNode | undefined;
    if (this.match('ELSE')) else_ = this.parseStatement() ?? undefined;
    return { kind: 'IfStmt', cond, then, else_, line };
  }

  private parseWhile(): WhileStmt {
    const line = this.peek().line;
    this.advance();
    this.expect('LPAREN');
    const cond = this.parseExpr();
    this.expect('RPAREN');
    const body = this.parseStatement()!;
    return { kind: 'WhileStmt', cond, body, line };
  }

  private parseDoWhile(): DoWhileStmt {
    const line = this.peek().line;
    this.advance();
    const body = this.parseStatement()!;
    this.expect('WHILE');
    this.expect('LPAREN');
    const cond = this.parseExpr();
    this.expect('RPAREN');
    this.match('SEMI');
    return { kind: 'DoWhileStmt', cond, body, line };
  }

  private parseFor(): ASTNode {
    const line = this.peek().line;
    this.advance();
    this.expect('LPAREN');

    // Detect for-each: for (Type name : iterable)
    const saved = this.pos;
    try {
      if (this.isTypeStart()) {
        const type = this.parseTypeName();
        while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') { this.advance(); this.advance(); }
        if (this.check('IDENT')) {
          const name = this.advance().value;
          if (this.check('COLON')) {
            this.advance();
            const iterable = this.parseExpr();
            this.expect('RPAREN');
            const body = this.parseStatement()!;
            return { kind: 'ForEachStmt', varType: type, varName: name, iterable, body, line };
          }
        }
      }
    } catch { /* fall through */ }
    this.pos = saved;

    // Regular for
    let init: ASTNode | undefined;
    if (!this.check('SEMI')) {
      if (this.isTypeStart() && this.isVarDecl()) init = this.parseVarDecl();
      else { init = { kind: 'ExprStmt', expr: this.parseExpr(), line: this.peek().line }; this.match('SEMI'); }
    } else this.advance();

    let cond: ASTNode | undefined;
    if (!this.check('SEMI')) cond = this.parseExpr();
    this.expect('SEMI');

    const update: ASTNode[] = [];
    while (!this.check('RPAREN') && !this.check('EOF')) {
      update.push(this.parseExpr());
      this.match('COMMA');
    }
    this.expect('RPAREN');
    const body = this.parseStatement()!;
    return { kind: 'ForStmt', init, cond, update, body, line };
  }

  private parseSwitch(): SwitchStmt {
    const line = this.peek().line;
    this.advance();
    this.expect('LPAREN');
    const expr = this.parseExpr();
    this.expect('RPAREN');
    this.expect('LBRACE');
    const cases: SwitchCase[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      const caseLine = this.peek().line;
      if (this.match('CASE')) {
        const value = this.parseExpr();
        this.expect('COLON');
        const stmts: ASTNode[] = [];
        while (!this.check('CASE') && !this.check('DEFAULT') && !this.check('RBRACE') && !this.check('EOF')) {
          const s = this.parseStatement(); if (s) stmts.push(s);
        }
        cases.push({ value, stmts, line: caseLine });
      } else if (this.match('DEFAULT')) {
        this.expect('COLON');
        const stmts: ASTNode[] = [];
        while (!this.check('CASE') && !this.check('RBRACE') && !this.check('EOF')) {
          const s = this.parseStatement(); if (s) stmts.push(s);
        }
        cases.push({ stmts, line: caseLine });
      } else { this.advance(); }
    }
    this.expect('RBRACE');
    return { kind: 'SwitchStmt', expr, cases, line };
  }

  // Expression parsing (recursive descent, Pratt-style precedence)
  private parseExpr(): ASTNode { return this.parseAssign(); }

  private parseAssign(): ASTNode {
    const left = this.parseTernary();
    const op = this.peek().type;
    if (['EQ', 'PLUS_EQ', 'MINUS_EQ', 'STAR_EQ', 'SLASH_EQ', 'PCT_EQ', 'AND_EQ', 'OR_EQ', 'XOR_EQ'].includes(op)) {
      const line = this.peek().line;
      this.advance();
      const value = this.parseAssign();
      return { kind: 'AssignExpr', op, target: left, value, line };
    }
    return left;
  }

  private parseTernary(): ASTNode {
    const cond = this.parseOr();
    if (this.match('QUESTION')) {
      const line = this.peek().line;
      const then = this.parseExpr();
      this.expect('COLON');
      const else_ = this.parseTernary();
      return { kind: 'TernaryExpr', cond, then, else_, line };
    }
    return cond;
  }

  private parseOr(): ASTNode { return this.parseBinary(['OR'], () => this.parseAnd()); }
  private parseAnd(): ASTNode { return this.parseBinary(['AND'], () => this.parseBitOr()); }
  private parseBitOr(): ASTNode { return this.parseBinary(['PIPE'], () => this.parseBitXor()); }
  private parseBitXor(): ASTNode { return this.parseBinary(['XOR'], () => this.parseBitAnd()); }
  private parseBitAnd(): ASTNode { return this.parseBinary(['AMP'], () => this.parseEquality()); }
  private parseEquality(): ASTNode { return this.parseBinary(['EQ_EQ', 'NEQ'], () => this.parseRelational()); }
  private parseRelational(): ASTNode {
    let left = this.parseShift();
    while (true) {
      const op = this.peek().type;
      if (!['LT', 'LTE', 'GT', 'GTE', 'INSTANCEOF'].includes(op)) break;
      const line = this.peek().line; this.advance();
      if (op === 'INSTANCEOF') { const t = this.parseTypeName(); left = { kind: 'BinaryExpr', op, left, right: { kind: 'LiteralExpr', value: t, litType: 'type', line }, line }; }
      else { const right = this.parseShift(); left = { kind: 'BinaryExpr', op, left, right, line }; }
    }
    return left;
  }
  private parseShift(): ASTNode { return this.parseBinary(['SHL', 'SHR', 'UNSIGNED_RS'], () => this.parseAdd()); }
  private parseAdd(): ASTNode { return this.parseBinary(['PLUS', 'MINUS'], () => this.parseMul()); }
  private parseMul(): ASTNode { return this.parseBinary(['STAR', 'SLASH', 'PCT'], () => this.parseUnary()); }

  private parseBinary(ops: string[], next: () => ASTNode): ASTNode {
    let left = next();
    while (ops.includes(this.peek().type)) {
      const line = this.peek().line;
      const op = this.advance().type;
      const right = next();
      left = { kind: 'BinaryExpr', op, left, right, line };
    }
    return left;
  }

  private parseUnary(): ASTNode {
    const line = this.peek().line;
    if (this.check('BANG')) { this.advance(); return { kind: 'UnaryExpr', op: '!', operand: this.parseUnary(), prefix: true, line }; }
    if (this.check('MINUS')) { this.advance(); return { kind: 'UnaryExpr', op: '-', operand: this.parseUnary(), prefix: true, line }; }
    if (this.check('PLUS')) { this.advance(); return { kind: 'UnaryExpr', op: '+', operand: this.parseUnary(), prefix: true, line }; }
    if (this.check('TILDE')) { this.advance(); return { kind: 'UnaryExpr', op: '~', operand: this.parseUnary(), prefix: true, line }; }
    if (this.check('INC')) { this.advance(); return { kind: 'UnaryExpr', op: '++', operand: this.parsePostfix(), prefix: true, line }; }
    if (this.check('DEC')) { this.advance(); return { kind: 'UnaryExpr', op: '--', operand: this.parsePostfix(), prefix: true, line }; }
    // Cast: (type) expr
    if (this.check('LPAREN') && this.isCast()) {
      this.advance();
      const t = this.parseTypeName();
      this.expect('RPAREN');
      return { kind: 'CastExpr', castType: t, expr: this.parseUnary(), line };
    }
    return this.parsePostfix();
  }

  private isCast(): boolean {
    let p = this.pos + 1;
    const t = this.tokens[p]?.type;
    if (!TYPE_TOKENS.has(t) && t !== 'IDENT') return false;
    p++;
    while (p < this.tokens.length && this.tokens[p].type === 'LBRACKET' && this.tokens[p+1]?.type === 'RBRACKET') {
      p += 2;
    }
    return this.tokens[p]?.type === 'RPAREN';
  }

  private parsePostfix(): ASTNode {
    let expr = this.parsePrimary();
    while (true) {
      const line = this.peek().line;
      if (this.check('INC') || this.check('DEC')) {
        const op = this.advance().type;
        expr = { kind: 'PostfixExpr', op: op === 'INC' ? '++' : '--', operand: expr, line };
      } else if (this.check('LBRACKET')) {
        this.advance();
        const index = this.parseExpr();
        this.expect('RBRACKET');
        expr = { kind: 'IndexExpr', obj: expr, index, line };
      } else if (this.check('DOT')) {
        this.advance();
        if (this.check('IDENT') || this.check('NEW') || TYPE_TOKENS.has(this.peek().type)) {
          const field = this.advance().value;
          if (this.check('LPAREN')) {
            this.advance();
            const args: ASTNode[] = [];
            while (!this.check('RPAREN') && !this.check('EOF')) { args.push(this.parseExpr()); this.match('COMMA'); }
            this.expect('RPAREN');
            expr = { kind: 'MethodCallExpr', obj: expr, method: field, args, line };
          } else {
            expr = { kind: 'FieldAccessExpr', obj: expr, field, line };
          }
        } else {
          break;
        }
      } else break;
    }
    return expr;
  }

  private parsePrimary(): ASTNode {
    const line = this.peek().line;

    if (this.check('INT_LIT')) return { kind: 'LiteralExpr', value: parseInt(this.advance().value), litType: 'int', line };
    if (this.check('LONG_LIT')) return { kind: 'LiteralExpr', value: parseInt(this.advance().value), litType: 'long', line };
    if (this.check('DOUBLE_LIT')) return { kind: 'LiteralExpr', value: parseFloat(this.advance().value), litType: 'double', line };
    if (this.check('STRING_LIT')) { const raw = this.advance().value; return { kind: 'LiteralExpr', value: raw.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\'), litType: 'string', line }; }
    if (this.check('CHAR_LIT')) { const raw = this.advance().value; const inner = raw.slice(1, -1); return { kind: 'LiteralExpr', value: inner === '\\n' ? '\n' : inner === '\\t' ? '\t' : inner[0], litType: 'char', line }; }
    if (this.check('TRUE')) { this.advance(); return { kind: 'LiteralExpr', value: true, litType: 'boolean', line }; }
    if (this.check('FALSE')) { this.advance(); return { kind: 'LiteralExpr', value: false, litType: 'boolean', line }; }
    if (this.check('NULL')) { this.advance(); return { kind: 'LiteralExpr', value: null, litType: 'null', line }; }
    if (this.check('THIS')) { this.advance(); return { kind: 'IdentExpr', name: 'this', line }; }
    if (this.check('SUPER')) { this.advance(); return { kind: 'IdentExpr', name: 'super', line }; }

    if (this.check('NEW')) {
      this.advance();
      const typeName = this.parseTypeName();
      if (this.check('LBRACKET')) {
        this.advance();
        const size = (!this.check('RBRACKET')) ? this.parseExpr() : { kind: 'LiteralExpr', value: 0, litType: 'int', line } as LiteralExpr;
        this.expect('RBRACKET');
        // multi-dim: skip extra []
        while (this.check('LBRACKET') && this.peek(1).type === 'RBRACKET') { this.advance(); this.advance(); }
        if (this.check('LBRACE')) {
          const init = this.parseArrayInit();
          return init;
        }
        return { kind: 'NewArrayExpr', elemType: typeName, size, line };
      }
      this.expect('LPAREN');
      const args: ASTNode[] = [];
      while (!this.check('RPAREN') && !this.check('EOF')) { args.push(this.parseExpr()); this.match('COMMA'); }
      this.expect('RPAREN');
      return { kind: 'NewObjectExpr', className: typeName, args, line };
    }

    if (this.check('LBRACE')) return this.parseArrayInit();

    if (this.check('LPAREN')) {
      this.advance();
      const expr = this.parseExpr();
      this.expect('RPAREN');
      return expr;
    }

    if (this.check('IDENT')) {
      const name = this.advance().value;
      if (this.check('LPAREN')) {
        this.advance();
        const args: ASTNode[] = [];
        while (!this.check('RPAREN') && !this.check('EOF')) { args.push(this.parseExpr()); this.match('COMMA'); }
        this.expect('RPAREN');
        return { kind: 'CallExpr', callee: { kind: 'IdentExpr', name, line }, args, line };
      }
      return { kind: 'IdentExpr', name, line };
    }

    // Skip unknown token
    this.advance();
    return { kind: 'LiteralExpr', value: 0, litType: 'int', line };
  }

  private parseArrayInit(): ArrayInitExpr {
    const line = this.peek().line;
    this.expect('LBRACE');
    const elements: ASTNode[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      if (this.check('LBRACE')) elements.push(this.parseArrayInit());
      else elements.push(this.parseExpr());
      this.match('COMMA');
    }
    this.expect('RBRACE');
    return { kind: 'ArrayInitExpr', elements, line };
  }
}

// ─── Runtime Values ───────────────────────────────────────────────────────────

export type JVal = number | boolean | string | null | JArray | JObject;

export interface JArray {
  __tag: 'array';
  data: JVal[];
  elemType: string;
}

export interface JObject {
  __tag: 'object';
  className: string;
  fields: Map<string, JVal>;
  internal?: any; // for built-in types
}

function mkArray(data: JVal[], elemType = 'int'): JArray {
  return { __tag: 'array', data, elemType };
}

function mkObject(className: string, internal?: any): JObject {
  return { __tag: 'object', className, fields: new Map(), internal };
}

function isArray(v: JVal): v is JArray { return typeof v === 'object' && v !== null && (v as any).__tag === 'array'; }
function isObject(v: JVal): v is JObject { return typeof v === 'object' && v !== null && (v as any).__tag === 'object'; }

function jToString(v: JVal): string {
  if (v === null) return 'null';
  if (isArray(v)) return '[' + v.data.map(jToString).join(', ') + ']';
  if (isObject(v)) {
    if (v.className === 'ArrayList' || v.className === 'LinkedList' || v.className === 'ArrayDeque') return '[' + (v.internal as JVal[]).map(jToString).join(', ') + ']';
    if (v.className === 'Stack') return 'Stack(' + (v.internal as JVal[]).map(jToString).join(', ') + ')';
    if (v.className === 'StringBuilder') return String(v.internal);
    if (v.className === 'HashMap' || v.className === 'TreeMap' || v.className === 'LinkedHashMap') { const m = v.internal as Map<string, JVal>; return '{' + [...m.entries()].map(([k, val]) => `${k}=${jToString(val)}`).join(', ') + '}'; }
    if (v.className === 'HashSet' || v.className === 'TreeSet' || v.className === 'LinkedHashSet') { const s = v.internal as Set<JVal>; return '{' + [...s].map(jToString).join(', ') + '}'; }
    if (v.className === 'ListNode') { let s = ''; let cur: JVal = v; while (isObject(cur) && cur.className === 'ListNode') { s += jToString(cur.fields.get('val') ?? 0) + '→'; cur = cur.fields.get('next') ?? null; } s += 'null'; return s; }
    return v.className + '{}';
  }
  return String(v);
}

// ─── Interpreter ─────────────────────────────────────────────────────────────

export interface ExecStep {
  line: number;
  description: string;
  vars: Map<string, JVal>;
  arrays: { name: string; data: JVal[]; highlightIdx: number[]; type: string }[];
  consoleOutput?: string;
  changedVar?: string;
  changedArray?: { name: string; idx: number };
}

class BreakSignal { constructor(public label?: string) {} }
class ContinueSignal { constructor(public label?: string) {} }
class ReturnSignal { constructor(public value: JVal) {} }

const MAX_STEPS = 2000;
const MAX_LOOP_ITER = 500;

export class Interpreter {
  private steps: ExecStep[] = [];
  private errors: string[] = [];
  private envStack: Map<string, JVal>[] = [new Map()];
  private arrayNames: Set<string> = new Set();
  private listNames: Set<string> = new Set();
  private nodeNames: Set<string> = new Set(); // user-defined linked list node variables
  private consoleBuffer: string[] = [];
  private stepCount = 0;
  private methods: Map<string, MethodDecl> = new Map();
  private classDefs: Map<string, ClassDecl> = new Map(); // user-defined class definitions
  private thisStack: JObject[] = []; // stack of `this` for constructors/methods
  private highlightMap: Map<string, number[]> = new Map(); // Persistent (e.g. for-each)
  private tempHighlightMap: Map<string, Set<number>> = new Map(); // Temporary (per step)

  private addTempHighlight(name: string, idx: number) {
    if (!this.tempHighlightMap.has(name)) this.tempHighlightMap.set(name, new Set());
    this.tempHighlightMap.get(name)!.add(idx);
  }

  interpret(code: string): { steps: ExecStep[]; errors: string[] } {
    try {
      const tokens = tokenize(code);
      const parser = new Parser(tokens);
      const ast = parser.parse();
      this.collectMethods(ast);
      this.executeProgram(ast);
    } catch (e: any) {
      this.errors.push(String(e?.message ?? e));
    }
    return { steps: this.steps, errors: this.errors };
  }

  private collectMethods(ast: Program) {
    for (const node of ast.body) {
      if (node.kind === 'ClassDecl') {
        this.classDefs.set(node.name, node);
        for (const m of node.members) {
          if (m.kind === 'MethodDecl') {
            // Store as ClassName.methodName for user-defined class methods
            this.methods.set(`${node.name}.${m.name}`, m);
            // Also store plain name for backward compat
            this.methods.set(m.name, m);
          }
        }
      } else if (node.kind === 'MethodDecl') {
        this.methods.set(node.name, node);
      }
    }
  }

  private executeProgram(ast: Program) {
    // Execute in order: top-level stmts first, then find main/first method
    let hasTopLevel = false;
    for (const node of ast.body) {
      if (node.kind !== 'ClassDecl' && node.kind !== 'MethodDecl') {
        this.execStmt(node);
        hasTopLevel = true;
      }
    }
    if (!hasTopLevel) {
      // Try to run main, then any other method
      const main = this.methods.get('main');
      if (main) { this.execMethod(main, []); return; }
      // Run first non-constructor method
      for (const [, m] of this.methods) {
        if (m.returnType !== 'void' || m.params.length <= 1) {
          try { this.execMethod(m, []); } catch {}
          return;
        }
      }
      // Execute class top-level stmts
      for (const node of ast.body) {
        if (node.kind === 'ClassDecl') {
          for (const m of node.members) {
            if (m.kind !== 'MethodDecl') this.execStmt(m);
          }
          // Execute first public method
          for (const m of node.members) {
            if (m.kind === 'MethodDecl') { try { this.execMethod(m, []); } catch {} return; }
          }
        }
      }
    }
  }

  private execMethod(method: MethodDecl, args: JVal[]): JVal {
    this.pushScope();
    for (let i = 0; i < method.params.length; i++) {
      const p = method.params[i];
      this.setVar(p.name, args[i] ?? null);
    }
    let result: JVal = null;
    try {
      this.execStmt(method.body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) result = sig.value;
      else throw sig;
    }
    this.popScope();
    return result;
  }

  private pushScope() { this.envStack.push(new Map()); }
  private popScope() { this.envStack.pop(); }
  private env(): Map<string, JVal> { return this.envStack[this.envStack.length - 1]; }

  private getVar(name: string): JVal {
    for (let i = this.envStack.length - 1; i >= 0; i--) {
      if (this.envStack[i].has(name)) return this.envStack[i].get(name) ?? null;
    }
    // Check built-in statics
    if (name === 'Integer') return mkObject('Integer');
    if (name === 'Math') return mkObject('Math');
    if (name === 'Arrays') return mkObject('Arrays');
    if (name === 'System') return mkObject('System');
    return null;
  }

  private setVar(name: string, value: JVal) {
    for (let i = this.envStack.length - 1; i >= 0; i--) {
      if (this.envStack[i].has(name)) { this.envStack[i].set(name, value); return; }
    }
    this.env().set(name, value);
  }

  private allVars(): Map<string, JVal> {
    const merged = new Map<string, JVal>();
    for (const scope of this.envStack) for (const [k, v] of scope) merged.set(k, v);
    return merged;
  }

  private snapArrays(): ExecStep['arrays'] {
    const result: ExecStep['arrays'] = [];
    const seen = new Set<string>();

    // Helper to detect if an object is a manual linked list node
    const isNodeObject = (v: JVal): v is JObject => {
      return isObject(v) && !['ArrayList','LinkedList','Stack','ArrayDeque','HashMap','TreeMap','LinkedHashMap',
        'HashSet','TreeSet','LinkedHashSet','StringBuilder','PriorityQueue','PrintStream','Math','Integer','Arrays',
        'Collections','System','ListNode','TreeNode','Iterator','ListIterator'].includes(v.className);
    };

    // Helper to trace a linked list chain from a head node
    const traceChain = (head: JObject): { vals: JVal[]; highlightedIdx: number } => {
      const vals: JVal[] = [];
      let cur: JVal = head;
      let hi = -1;
      while (isObject(cur) && cur.className === head.className) {
        // Find the 'data' or 'val' or first numeric field
        const dataField = cur.fields.has('data') ? 'data' : cur.fields.has('val') ? 'val' : cur.fields.keys().next().value;
        if (dataField === undefined) break;
        vals.push(cur.fields.get(dataField) ?? null);
        // Find next pointer field (next, nextNode, link, etc.)
        let nextField: string | undefined;
        for (const [k, fv] of cur.fields) {
          if (k !== dataField && (isObject(fv) || fv === null)) { nextField = k; break; }
        }
        if (!nextField) break;
        cur = cur.fields.get(nextField) ?? null;
        if (vals.length > 50) break; // safety
      }
      return { vals, highlightedIdx: hi };
    };

    for (const name of [...this.arrayNames, ...this.listNames, ...this.nodeNames]) {
      if (seen.has(name)) continue;
      seen.add(name);
      const v = this.getVar(name);
      if (!v) continue;
      if (isArray(v)) {
        const pers = this.highlightMap.get(name) ?? [];
        const temp = Array.from(this.tempHighlightMap.get(name) ?? []);
        const highlightIdx = Array.from(new Set([...pers, ...temp]));
        result.push({ name, data: [...v.data], highlightIdx, type: 'array' });
      } else if (isObject(v)) {
        const cls = v.className;
        if (['ArrayList', 'LinkedList', 'ArrayDeque'].includes(cls)) {
          const pers = this.highlightMap.get(name) ?? [];
          const temp = Array.from(this.tempHighlightMap.get(name) ?? []);
          const highlightIdx = Array.from(new Set([...pers, ...temp]));
          result.push({ name, data: [...(v.internal as JVal[])], highlightIdx, type: 'list' });
        } else if (cls === 'Stack') {
          result.push({ name, data: [...(v.internal as JVal[])], highlightIdx: [], type: 'stack' });
        } else if (['HashMap', 'TreeMap', 'LinkedHashMap'].includes(cls)) {
          const m = v.internal as Map<string, JVal>;
          const pairs: JVal[] = [];
          for (const [k, val] of m) pairs.push(`${k}:${jToString(val)}` as JVal);
          result.push({ name, data: pairs, highlightIdx: [], type: 'map' });
        } else if (['HashSet', 'TreeSet', 'LinkedHashSet'].includes(cls)) {
          const s = v.internal as Set<JVal>;
          result.push({ name, data: [...s], highlightIdx: [], type: 'set' });
        } else if (cls === 'ListNode') {
          const chain: JVal[] = [];
          let cur: JVal = v;
          while (isObject(cur) && cur.className === 'ListNode') {
            chain.push(cur.fields.get('val') ?? 0);
            cur = cur.fields.get('next') ?? null;
          }
          result.push({ name, data: chain, highlightIdx: [], type: 'linkedlist' });
        } else if (isNodeObject(v)) {
          // User-defined linked list node (e.g. class Node { int data; Node next; })
          const { vals } = traceChain(v);
          if (vals.length > 0) {
            result.push({ name, data: vals, highlightIdx: [], type: 'linkedlist' });
          }
        }
      }
    }

    // Also scan ALL variables for node objects we haven't tracked yet
    const allVars = this.allVars();
    for (const [vname, vval] of allVars) {
      if (seen.has(vname)) continue;
      if (!isNodeObject(vval)) continue;
      seen.add(vname);
      const { vals } = traceChain(vval as JObject);
      if (vals.length > 0) {
        result.push({ name: vname, data: vals, highlightIdx: [], type: 'linkedlist' });
        this.nodeNames.add(vname);
      }
    }

    return result;
  }

  private recordStep(line: number, description: string, consoleOutput?: string, changedVar?: string, changedArray?: { name: string; idx: number }) {
    if (this.stepCount++ >= MAX_STEPS) throw new Error('Step limit reached (2000). Reduce loop iterations.');
    const vars = this.allVars();
    const arrays = this.snapArrays();
    this.steps.push({ line, description, vars, arrays, consoleOutput, changedVar, changedArray });
    this.tempHighlightMap.clear();
  }

  private execStmt(node: ASTNode) {
    if (!node) return;
    switch (node.kind) {
      case 'BlockStmt':
        this.pushScope();
        for (const s of node.stmts) this.execStmt(s);
        this.popScope();
        break;

      case 'VarDeclStmt': {
        for (const decl of node.decls) {
          const val = decl.init ? this.evalExpr(decl.init) : this.defaultValue(node.varType, node.isArray);
          this.env().set(decl.name, val);
          if (node.isArray || node.varType.includes('[]')) this.arrayNames.add(decl.name);
          if (isObject(val as JVal) && ['ArrayList', 'LinkedList', 'Stack', 'ArrayDeque', 'HashMap', 'TreeMap', 'LinkedHashMap', 'HashSet', 'TreeSet', 'LinkedHashSet'].includes((val as JObject).className)) {
            this.listNames.add(decl.name);
          }
          // Track user-defined node objects (for manual linked list visualization)
          if (isObject(val as JVal) && this.classDefs.has((val as JObject).className)) {
            this.nodeNames.add(decl.name);
          }
          const desc = `${node.varType} ${decl.name} = ${jToString(val as JVal)}`;
          this.recordStep(node.line, desc, undefined, decl.name);
        }
        break;
      }

      case 'ExprStmt':
        this.evalExpr(node.expr);
        break;

      case 'IfStmt': {
        const cond = this.evalExpr(node.cond);
        this.recordStep(node.line, `if (${this.exprDesc(node.cond)}) → ${cond ? 'true ✓' : 'false ✗'}`);
        if (cond) this.execStmt(node.then);
        else if (node.else_) this.execStmt(node.else_);
        break;
      }

      case 'WhileStmt': {
        let iter = 0;
        while (true) {
          if (iter++ > MAX_LOOP_ITER) throw new Error('Loop limit reached.');
          const cond = this.evalExpr(node.cond);
          this.recordStep(node.line, `while (${this.exprDesc(node.cond)}) → ${cond ? 'true, enter loop' : 'false, exit loop'}`);
          if (!cond) break;
          try { this.execStmt(node.body); }
          catch (sig) { if (sig instanceof BreakSignal) break; if (sig instanceof ContinueSignal) continue; throw sig; }
        }
        break;
      }

      case 'DoWhileStmt': {
        let iter = 0;
        do {
          if (iter++ > MAX_LOOP_ITER) throw new Error('Loop limit reached.');
          try { this.execStmt(node.body); }
          catch (sig) { if (sig instanceof BreakSignal) break; if (sig instanceof ContinueSignal) { const c = this.evalExpr(node.cond); if (!c) break; continue; } throw sig; }
          const cond = this.evalExpr(node.cond);
          this.recordStep(node.line, `do-while (${this.exprDesc(node.cond)}) → ${cond ? 'continue' : 'exit'}`);
          if (!cond) break;
        } while (true);
        break;
      }

      case 'ForStmt': {
        this.pushScope();
        if (node.init) this.execStmt(node.init);
        let iter = 0;
        while (true) {
          if (iter++ > MAX_LOOP_ITER) throw new Error('Loop limit reached.');
          if (node.cond) {
            const cond = this.evalExpr(node.cond);
            this.recordStep(node.line, `for: check ${this.exprDesc(node.cond)} → ${cond ? 'true' : 'false, exit'}`);
            if (!cond) break;
          }
          try { this.execStmt(node.body); }
          catch (sig) { if (sig instanceof BreakSignal) break; if (sig instanceof ContinueSignal) {} else throw sig; }
          if (node.update) for (const u of node.update) this.evalExpr(u);
        }
        this.popScope();
        break;
      }

      case 'ForEachStmt': {
        const iterable = this.evalExpr(node.iterable);
        let items: JVal[] = [];
        if (isArray(iterable)) items = [...iterable.data];
        else if (isObject(iterable)) {
          if (['ArrayList', 'LinkedList', 'ArrayDeque', 'Stack'].includes(iterable.className)) items = [...(iterable.internal as JVal[])];
          else if (iterable.className === 'HashSet' || iterable.className === 'TreeSet' || iterable.className === 'LinkedHashSet') items = [...(iterable.internal as Set<JVal>)];
        }
        this.pushScope();
        let idx = 0;
        for (const item of items) {
          this.env().set(node.varName, item);
          this.recordStep(node.line, `for-each: ${node.varName} = ${jToString(item)} (index ${idx})`);
          // Highlight current index in the iterable array
          const iterName = node.iterable.kind === 'IdentExpr' ? node.iterable.name : undefined;
          if (iterName) this.highlightMap.set(iterName, [idx]);
          try { this.execStmt(node.body); }
          catch (sig) { if (sig instanceof BreakSignal) break; if (sig instanceof ContinueSignal) { idx++; continue; } throw sig; }
          idx++;
        }
        if (node.iterable.kind === 'IdentExpr') this.highlightMap.delete(node.iterable.name);
        this.popScope();
        break;
      }

      case 'ReturnStmt': {
        const val = node.value ? this.evalExpr(node.value) : null;
        this.recordStep(node.line, `return ${jToString(val)}`);
        throw new ReturnSignal(val);
      }

      case 'BreakStmt':
        this.recordStep(node.line, 'break');
        throw new BreakSignal();

      case 'ContinueStmt':
        this.recordStep(node.line, 'continue');
        throw new ContinueSignal();

      case 'SwitchStmt': {
        const val = this.evalExpr(node.expr);
        this.recordStep(node.line, `switch (${jToString(val)})`);
        let matched = false;
        for (const c of node.cases) {
          if (!matched) {
            if (c.value === undefined) { matched = true; }
            else { const cv = this.evalExpr(c.value); if (cv === val) matched = true; }
          }
          if (matched) {
            for (const s of c.stmts) {
              try { this.execStmt(s); } catch (sig) { if (sig instanceof BreakSignal) return; throw sig; }
            }
          }
        }
        break;
      }

      case 'FieldDecl': {
        const val = node.init ? this.evalExpr(node.init) : null;
        this.env().set(node.name, val as JVal);
        break;
      }

      case 'MethodDecl': break; // already collected
      case 'ClassDecl':
        // Register class definition at runtime too (for dynamic code)
        this.classDefs.set(node.name, node);
        for (const m of node.members) {
          if (m.kind === 'MethodDecl') {
            this.methods.set(`${node.name}.${m.name}`, m);
            this.methods.set(m.name, m);
          }
        }
        break;
      case 'Program':
        this.executeProgram(node as unknown as Program);
        break;
    }
  }

  private defaultValue(type: string, isArray: boolean): JVal {
    if (isArray) return mkArray([]);
    if (type === 'boolean') return false;
    if (type === 'String' || type === 'STRING_T') return '';
    if (type === 'char') return '\0';
    return 0;
  }

  // Evaluate expression and return value
  evalExpr(node: ASTNode): JVal {
    if (!node) return null;
    switch (node.kind) {
      case 'LiteralExpr': return node.value as JVal;

      case 'IdentExpr': return this.getVar(node.name);

      case 'ArrayInitExpr': {
        const data = node.elements.map(e => this.evalExpr(e));
        return mkArray(data);
      }

      case 'NewArrayExpr': {
        const size = Number(this.evalExpr(node.size));
        return mkArray(Array(size).fill(0));
      }

      case 'NewObjectExpr': {
        const cls = node.className.replace(/<.*>/, '');
        const args = node.args.map(a => this.evalExpr(a));
        if (cls === 'ArrayList' || cls === 'LinkedList' || cls === 'ArrayDeque') {
          if (args.length > 0 && isArray(args[0])) return mkObject(cls, [...(args[0] as JArray).data]);
          return mkObject(cls, []);
        }
        if (cls === 'Stack') return mkObject('Stack', []);
        if (cls === 'PriorityQueue') return mkObject('PriorityQueue', []);
        if (cls === 'HashMap' || cls === 'TreeMap' || cls === 'LinkedHashMap') return mkObject(cls, new Map<string, JVal>());
        if (cls === 'HashSet' || cls === 'TreeSet' || cls === 'LinkedHashSet') return mkObject(cls, new Set<JVal>());
        if (cls === 'StringBuilder') return mkObject('StringBuilder', args[0] !== undefined ? String(args[0]) : '');
        if (cls === 'ListNode') {
          const obj = mkObject('ListNode');
          obj.fields.set('val', args[0] ?? 0);
          obj.fields.set('next', args[1] ?? null);
          return obj;
        }
        if (cls === 'TreeNode') {
          const obj = mkObject('TreeNode');
          obj.fields.set('val', args[0] ?? 0);
          obj.fields.set('left', args[1] ?? null);
          obj.fields.set('right', args[2] ?? null);
          return obj;
        }

        // ─── User-defined class instantiation ────────────────────────────
        const classDef = this.classDefs.get(cls);
        if (classDef) {
          const obj = mkObject(cls);
          // Initialize declared fields to their default values
          for (const member of classDef.members) {
            if (member.kind === 'FieldDecl') {
              const fval = member.init ? this.evalExpr(member.init) : this.defaultValue(member.varType, false);
              obj.fields.set(member.name, fval as JVal);
            }
          }
          // Find the constructor (MethodDecl with same name as class or name 'constructor')
          const ctor = classDef.members.find(
            m => m.kind === 'MethodDecl' && (m.name === cls || m.name === 'constructor')
          ) as MethodDecl | undefined;
          if (ctor) {
            this.thisStack.push(obj);
            this.pushScope();
            this.env().set('this', obj);
            for (let pi = 0; pi < ctor.params.length; pi++) {
              this.env().set(ctor.params[pi].name, args[pi] ?? null);
            }
            try { this.execStmt(ctor.body); }
            catch (sig) { if (!(sig instanceof ReturnSignal)) throw sig; }
            this.popScope();
            this.thisStack.pop();
          }
          return obj;
        }

        // Fallback generic object
        const obj = mkObject(cls);
        return obj;
      }

      case 'UnaryExpr': {
        if (node.op === '-') return -Number(this.evalExpr(node.operand));
        if (node.op === '+') return +Number(this.evalExpr(node.operand));
        if (node.op === '!') return !this.evalExpr(node.operand);
        if (node.op === '~') return ~Number(this.evalExpr(node.operand));
        if (node.op === '++' || node.op === '--') {
          const delta = node.op === '++' ? 1 : -1;
          const cur = Number(this.evalExpr(node.operand));
          const newVal = cur + delta;
          this.assign(node.operand, newVal);
          return newVal;
        }
        return null;
      }

      case 'PostfixExpr': {
        const cur = Number(this.evalExpr(node.operand));
        const newVal = node.op === '++' ? cur + 1 : cur - 1;
        this.assign(node.operand, newVal);
        return cur; // postfix returns old value
      }

      case 'BinaryExpr': {
        const { op, left, right } = node;
        if (op === 'AND') { const l = this.evalExpr(left); return l ? this.evalExpr(right) : false; }
        if (op === 'OR') { const l = this.evalExpr(left); return l ? true : this.evalExpr(right); }
        const l = this.evalExpr(left);
        const r = this.evalExpr(right);
        switch (op) {
          case 'PLUS': return (typeof l === 'string' || typeof r === 'string') ? String(jToString(l)) + jToString(r) : Number(l) + Number(r);
          case 'MINUS': return Number(l) - Number(r);
          case 'STAR': return Number(l) * Number(r);
          case 'SLASH': return Math.trunc(Number(l) / Number(r));
          case 'PCT': return Number(l) % Number(r);
          case 'EQ_EQ': return l === r;
          case 'NEQ': return l !== r;
          case 'LT': return Number(l) < Number(r);
          case 'LTE': return Number(l) <= Number(r);
          case 'GT': return Number(l) > Number(r);
          case 'GTE': return Number(l) >= Number(r);
          case 'AMP': return Number(l) & Number(r);
          case 'PIPE': return Number(l) | Number(r);
          case 'XOR': return Number(l) ^ Number(r);
          case 'SHL': return Number(l) << Number(r);
          case 'SHR': return Number(l) >> Number(r);
          case 'UNSIGNED_RS': return Number(l) >>> Number(r);
          default: return 0;
        }
      }

      case 'TernaryExpr': {
        const c = this.evalExpr(node.cond);
        return c ? this.evalExpr(node.then) : this.evalExpr(node.else_);
      }

      case 'AssignExpr': {
        let val = this.evalExpr(node.value);
        if (node.op !== 'EQ') {
          const cur = this.evalExpr(node.target);
          const ops: Record<string, (a: number, b: number) => number> = {
            'PLUS_EQ': (a, b) => a + b, 'MINUS_EQ': (a, b) => a - b,
            'STAR_EQ': (a, b) => a * b, 'SLASH_EQ': (a, b) => Math.trunc(a / b),
            'PCT_EQ': (a, b) => a % b, 'AND_EQ': (a, b) => a & b,
            'OR_EQ': (a, b) => a | b, 'XOR_EQ': (a, b) => a ^ b,
          };
          if (node.op === 'PLUS_EQ' && (typeof cur === 'string' || typeof val === 'string')) {
            val = jToString(cur) + jToString(val);
          } else {
            val = ops[node.op]?.(Number(cur), Number(val)) ?? 0;
          }
        }
        const desc = this.assignDesc(node.target, val);
        this.assign(node.target, val);
        if (desc) this.recordStep(node.line, desc, undefined, node.target.kind === 'IdentExpr' ? node.target.name : undefined);
        return val;
      }

      case 'IndexExpr': {
        const arr = this.evalExpr(node.obj);
        const idx = Number(this.evalExpr(node.index));
        if (isArray(arr)) {
          const arrName = node.obj.kind === 'IdentExpr' ? node.obj.name : undefined;
          if (arrName) this.addTempHighlight(arrName, idx);
          return arr.data[idx] ?? null;
        }
        if (isObject(arr) && ['ArrayList', 'LinkedList'].includes(arr.className)) {
          return (arr.internal as JVal[])[idx] ?? null;
        }
        return null;
      }

      case 'FieldAccessExpr': {
        // Handle `this` keyword
        if (node.obj.kind === 'IdentExpr' && node.obj.name === 'this') {
          const self = this.thisStack[this.thisStack.length - 1];
          if (self) return self.fields.get(node.field) ?? null;
          return null;
        }
        const obj = this.evalExpr(node.obj);
        if (node.obj.kind === 'IdentExpr' && node.obj.name === 'System' && node.field === 'out') return mkObject('PrintStream');
        if (isArray(obj) && node.field === 'length') return obj.data.length;
        if (isObject(obj)) {
          if (['ArrayList', 'LinkedList', 'Stack', 'ArrayDeque'].includes(obj.className) && node.field === 'size') return (obj.internal as JVal[]).length;
          // Support Integer.MAX_VALUE / MIN_VALUE as field access
          if (obj.className === 'Integer' && node.field === 'MAX_VALUE') return 2147483647;
          if (obj.className === 'Integer' && node.field === 'MIN_VALUE') return -2147483648;
          return obj.fields.get(node.field) ?? null;
        }
        if (typeof obj === 'string' && node.field === 'length') return obj.length;
        return null;
      }

      case 'MethodCallExpr': {
        const obj = this.evalExpr(node.obj);
        const args = node.args.map(a => this.evalExpr(a));
        return this.callMethod(obj, node.obj.kind === 'IdentExpr' ? node.obj.name : '?', node.method, args, node.line);
      }

      case 'CallExpr': {
        const callee = node.callee;
        const args = node.args.map(a => this.evalExpr(a));
        if (callee.kind === 'IdentExpr') {
          const name = callee.name;
          // User-defined method call
          const method = this.methods.get(name);
          if (method) {
            const result = this.execMethod(method, args);
            this.recordStep(node.line, `call ${name}(${args.map(jToString).join(', ')}) → ${jToString(result)}`);
            return result;
          }
          // Built-in functions
          if (name === 'System') return mkObject('System');
          if (name === 'Math') return mkObject('Math');
        }
        if (callee.kind === 'FieldAccessExpr') {
          const obj = this.evalExpr((callee as FieldAccessExpr).obj);
          return this.callMethod(obj, '', (callee as FieldAccessExpr).field, args, node.line);
        }
        return null;
      }

      case 'CastExpr': {
        const v = this.evalExpr(node.expr);
        if (node.castType === 'int' || node.castType === 'long' || node.castType === 'byte' || node.castType === 'short') return Math.trunc(Number(v));
        if (node.castType === 'double' || node.castType === 'float') return Number(v);
        if (node.castType === 'char') return typeof v === 'number' ? String.fromCharCode(v) : String(v)[0] ?? '\0';
        if (node.castType === 'String') return jToString(v);
        return v;
      }

      default: return null;
    }
  }

  private callMethod(obj: JVal, objName: string, method: string, args: JVal[], line: number): JVal {
    const prevSteps = this.steps.length;
    const result = this._callMethod(obj, objName, method, args, line);
    if (this.steps.length === prevSteps) {
      let caller = objName;
      if (!caller || caller === '?') {
        if (isObject(obj)) caller = obj.className;
        else if (typeof obj === 'string') caller = `"${obj}"`;
        else if (isArray(obj)) caller = 'array';
        else caller = '?';
      }
      this.recordStep(line, `${caller}.${method}(${args.map(jToString).join(', ')}) → ${jToString(result)}`);
    }
    return result;
  }

  private _callMethod(obj: JVal, objName: string, method: string, args: JVal[], line: number): JVal {
    // System.out.println / System.out.print
    if (isObject(obj) && (obj.className === 'PrintStream' || method === 'println' || method === 'print' || method === 'printf')) {
      const text = args.map(jToString).join(' ');
      this.recordStep(line, `System.out.${method}("${text}")`, text);
      return null;
    }

    // Math.*
    if ((isObject(obj) && obj.className === 'Math') || objName === 'Math') {
      const a = Number(args[0]), b = Number(args[1]);
      switch (method) {
        case 'max': return Math.max(a, b);
        case 'min': return Math.min(a, b);
        case 'abs': return Math.abs(a);
        case 'pow': return Math.pow(a, b);
        case 'sqrt': return Math.sqrt(a);
        case 'floor': return Math.floor(a);
        case 'ceil': return Math.ceil(a);
        case 'round': return Math.round(a);
        case 'log': return Math.log(a);
        case 'log10': return Math.log10(a);
        case 'random': return Math.random();
      }
      return 0;
    }

    // Arrays.*
    if ((isObject(obj) && obj.className === 'Arrays') || objName === 'Arrays') {
      switch (method) {
        case 'sort': {
          if (isArray(args[0])) { args[0].data.sort((a, b) => Number(a) - Number(b)); this.recordStep(line, `Arrays.sort(${objName}) — sorted ascending`); }
          return null;
        }
        case 'fill': {
          if (isArray(args[0])) { args[0].data.fill(args[1] ?? 0); this.recordStep(line, `Arrays.fill(${jToString(args[0])}, ${args[1]})`); }
          return null;
        }
        case 'toString': return isArray(args[0]) ? '[' + (args[0] as JArray).data.join(', ') + ']' : '[]';
        case 'copyOf': {
          if (isArray(args[0])) { const newLen = Number(args[1]); const copy = [...args[0].data]; while (copy.length < newLen) copy.push(0); return mkArray(copy.slice(0, newLen)); }
          return mkArray([]);
        }
        case 'copyOfRange': {
          if (isArray(args[0])) { return mkArray(args[0].data.slice(Number(args[1]), Number(args[2]))); }
          return mkArray([]);
        }
      }
      return null;
    }

    // Integer.*
    if ((isObject(obj) && obj.className === 'Integer') || objName === 'Integer') {
      if (method === 'parseInt') return parseInt(String(args[0]));
      if (method === 'toString') return String(Number(args[0]));
      if (method === 'MAX_VALUE') return 2147483647;
      if (method === 'MIN_VALUE') return -2147483648;
      if (method === 'valueOf') return Number(args[0]);
      return null;
    }

    // Collections.*
    if (objName === 'Collections') {
      if (method === 'sort' && isObject(args[0])) { (args[0].internal as JVal[]).sort((a, b) => Number(a) - Number(b)); this.recordStep(line, 'Collections.sort()'); }
      if (method === 'reverse' && isObject(args[0])) { (args[0].internal as JVal[]).reverse(); this.recordStep(line, 'Collections.reverse()'); }
      return null;
    }

    // String methods
    if (typeof obj === 'string') {
      switch (method) {
        case 'length': return obj.length;
        case 'charAt': return obj[Number(args[0])] ?? '\0';
        case 'substring': return args[1] !== undefined ? obj.slice(Number(args[0]), Number(args[1])) : obj.slice(Number(args[0]));
        case 'indexOf': return obj.indexOf(String(args[0]), Number(args[1] ?? 0));
        case 'lastIndexOf': return obj.lastIndexOf(String(args[0]));
        case 'contains': return obj.includes(jToString(args[0]));
        case 'equals': return obj === jToString(args[0]);
        case 'equalsIgnoreCase': return obj.toLowerCase() === jToString(args[0]).toLowerCase();
        case 'startsWith': return obj.startsWith(jToString(args[0]));
        case 'endsWith': return obj.endsWith(jToString(args[0]));
        case 'replace': return obj.split(jToString(args[0])).join(jToString(args[1]));
        case 'toLowerCase': return obj.toLowerCase();
        case 'toUpperCase': return obj.toUpperCase();
        case 'trim': return obj.trim();
        case 'split': return mkArray(obj.split(jToString(args[0])).map(s => s as JVal));
        case 'toCharArray': return mkArray([...obj].map(c => c as JVal), 'char');
        case 'isEmpty': return obj.length === 0;
        case 'valueOf': return String(args[0]);
        case 'compareTo': return obj < jToString(args[0]) ? -1 : obj > jToString(args[0]) ? 1 : 0;
      }
    }

    // Array methods
    if (isArray(obj)) {
      if (method === 'clone') return mkArray([...obj.data]);
      return null;
    }

    // Object methods
    if (isObject(obj)) {
      const cls = obj.className;

      // ArrayList / LinkedList / ArrayDeque
      if (['ArrayList', 'LinkedList', 'ArrayDeque'].includes(cls)) {
        const list = obj.internal as JVal[];
        switch (method) {
          case 'add': {
            if (args.length === 2) { list.splice(Number(args[0]), 0, args[1]); this.recordStep(line, `${objName}.add(${args[0]}, ${jToString(args[1])}) — insert at index ${args[0]}`); }
            else { list.push(args[0] ?? null); this.recordStep(line, `${objName}.add(${jToString(args[0])}) → size=${list.length}`, undefined, undefined, { name: objName, idx: list.length - 1 }); this.addTempHighlight(objName, list.length - 1); }
            return true;
          }
          case 'addFirst': case 'offerFirst': case 'push': list.unshift(args[0] ?? null); this.recordStep(line, `${objName}.addFirst(${jToString(args[0])})`); return null;
          case 'addLast': case 'offerLast': case 'offer': list.push(args[0] ?? null); this.recordStep(line, `${objName}.offer(${jToString(args[0])}) → size=${list.length}`); this.addTempHighlight(objName, list.length - 1); return true;
          case 'get': { this.addTempHighlight(objName, Number(args[0])); return list[Number(args[0])] ?? null; }
          case 'set': { const old = list[Number(args[0])]; list[Number(args[0])] = args[1] ?? null; this.recordStep(line, `${objName}.set(${args[0]}, ${jToString(args[1])}) — was ${jToString(old)}`); return old; }
          case 'remove': {
            if (args.length === 0 || args[0] === undefined) { const v = list.shift(); this.recordStep(line, `${objName}.remove() → ${jToString(v ?? null)}`); this.addTempHighlight(objName, 0); return v ?? null; }
            if (typeof args[0] === 'number' && args[0] < list.length && Number.isInteger(args[0])) { const [v] = list.splice(Number(args[0]), 1); this.recordStep(line, `${objName}.remove(${args[0]}) → ${jToString(v ?? null)}`); return v ?? null; }
            const idx = list.findIndex(x => x === args[0]); if (idx >= 0) { list.splice(idx, 1); this.recordStep(line, `${objName}.remove(${jToString(args[0])})`); } return idx >= 0;
          }
          case 'poll': case 'pollFirst': { const v = list.shift(); this.recordStep(line, `${objName}.poll() → ${jToString(v ?? null)}`); return v ?? null; }
          case 'pollLast': { const v = list.pop(); this.recordStep(line, `${objName}.pollLast() → ${jToString(v ?? null)}`); return v ?? null; }
          case 'peek': case 'peekFirst': case 'element': return list[0] ?? null;
          case 'peekLast': return list[list.length - 1] ?? null;
          case 'size': return list.length;
          case 'isEmpty': return list.length === 0;
          case 'contains': return list.includes(args[0]);
          case 'clear': list.length = 0; this.recordStep(line, `${objName}.clear()`); return null;
          case 'indexOf': return list.indexOf(args[0]);
          case 'toArray': return mkArray([...list]);
          case 'sort': list.sort((a, b) => Number(a) - Number(b)); this.recordStep(line, `${objName}.sort()`); return null;
          case 'toString': return '[' + list.map(jToString).join(', ') + ']';
          case 'subList': return mkObject('ArrayList', list.slice(Number(args[0]), Number(args[1])));
          case 'getFirst': return list[0] ?? null;
          case 'getLast': return list[list.length - 1] ?? null;
          case 'iterator': case 'listIterator': {
            const it = mkObject(method === 'iterator' ? 'Iterator' : 'ListIterator');
            it.internal = { items: [...list], index: 0 };
            return it;
          }
        }
      }

      // Stack
      if (cls === 'Stack') {
        const stack = obj.internal as JVal[];
        switch (method) {
          case 'push': stack.push(args[0] ?? null); this.recordStep(line, `${objName}.push(${jToString(args[0])}) → top=${jToString(args[0])}`); return args[0];
          case 'pop': { const v = stack.pop(); this.recordStep(line, `${objName}.pop() → ${jToString(v ?? null)}`); return v ?? null; }
          case 'peek': return stack[stack.length - 1] ?? null;
          case 'isEmpty': return stack.length === 0;
          case 'size': return stack.length;
          case 'contains': return stack.includes(args[0]);
          case 'clear': stack.length = 0; return null;
          case 'search': { const i = stack.lastIndexOf(args[0]); return i >= 0 ? stack.length - i : -1; }
        }
      }

      // PriorityQueue (min-heap simulation)
      if (cls === 'PriorityQueue') {
        const pq = obj.internal as JVal[];
        switch (method) {
          case 'offer': case 'add': pq.push(args[0] ?? null); pq.sort((a, b) => Number(a) - Number(b)); this.recordStep(line, `${objName}.offer(${jToString(args[0])})`); return true;
          case 'poll': { const v = pq.shift(); this.recordStep(line, `${objName}.poll() → ${jToString(v ?? null)}`); return v ?? null; }
          case 'peek': return pq[0] ?? null;
          case 'isEmpty': return pq.length === 0;
          case 'size': return pq.length;
        }
      }

      // HashMap / TreeMap / LinkedHashMap
      if (cls === 'HashMap' || cls === 'TreeMap' || cls === 'LinkedHashMap') {
        const map = obj.internal as Map<string, JVal>;
        switch (method) {
          case 'put': { const prev = map.get(jToString(args[0])); map.set(jToString(args[0]), args[1] ?? null); this.recordStep(line, `${objName}.put(${jToString(args[0])}, ${jToString(args[1])})`); return prev ?? null; }
          case 'get': return map.get(jToString(args[0])) ?? null;
          case 'getOrDefault': return map.get(jToString(args[0])) ?? (args[1] ?? null);
          case 'containsKey': return map.has(jToString(args[0]));
          case 'containsValue': return [...map.values()].includes(args[0]);
          case 'remove': { const v = map.get(jToString(args[0])) ?? null; map.delete(jToString(args[0])); this.recordStep(line, `${objName}.remove(${jToString(args[0])})`); return v; }
          case 'size': return map.size;
          case 'isEmpty': return map.size === 0;
          case 'keySet': return mkObject('HashSet', new Set([...map.keys()]));
          case 'values': return mkObject('ArrayList', [...map.values()]);
          case 'clear': map.clear(); return null;
          case 'putIfAbsent': { if (!map.has(jToString(args[0]))) map.set(jToString(args[0]), args[1] ?? null); return map.get(jToString(args[0])) ?? null; }
          case 'merge': { const cur = map.get(jToString(args[0])) ?? 0; map.set(jToString(args[0]), Number(cur) + Number(args[1])); return null; }
        }
      }

      // HashSet / TreeSet / LinkedHashSet
      if (cls === 'HashSet' || cls === 'TreeSet' || cls === 'LinkedHashSet') {
        const set = obj.internal as Set<JVal>;
        switch (method) {
          case 'add': { const had = set.has(args[0]); set.add(args[0] ?? null); this.recordStep(line, `${objName}.add(${jToString(args[0])})`); return !had; }
          case 'remove': { const had = set.has(args[0]); set.delete(args[0]); return had; }
          case 'contains': return set.has(args[0]);
          case 'size': return set.size;
          case 'isEmpty': return set.size === 0;
          case 'clear': set.clear(); return null;
          case 'iterator': {
            const it = mkObject('Iterator');
            it.internal = { items: [...set], index: 0 };
            return it;
          }
        }
      }

      // Iterator / ListIterator
      if (cls === 'Iterator' || cls === 'ListIterator') {
        const state = obj.internal as { items: JVal[], index: number };
        switch (method) {
          case 'hasNext': return state.index < state.items.length;
          case 'next': {
            const val = state.items[state.index++];
            this.recordStep(line, `${objName}.next() → ${jToString(val)}`);
            return val ?? null;
          }
          case 'remove': return null;
        }
      }

      // StringBuilder
      if (cls === 'StringBuilder') {
        switch (method) {
          case 'append': obj.internal = String(obj.internal) + jToString(args[0]); this.recordStep(line, `sb.append(${jToString(args[0])}) → "${obj.internal}"`); return obj;
          case 'insert': { const s = String(obj.internal); const idx = Number(args[0]); obj.internal = s.slice(0, idx) + jToString(args[1]) + s.slice(idx); return obj; }
          case 'delete': { const s = String(obj.internal); obj.internal = s.slice(0, Number(args[0])) + s.slice(Number(args[1])); return obj; }
          case 'deleteCharAt': { const s = String(obj.internal); obj.internal = s.slice(0, Number(args[0])) + s.slice(Number(args[0]) + 1); return obj; }
          case 'toString': return String(obj.internal);
          case 'length': return String(obj.internal).length;
          case 'charAt': return String(obj.internal)[Number(args[0])] ?? '\0';
          case 'reverse': obj.internal = String(obj.internal).split('').reverse().join(''); return obj;
          case 'setCharAt': { const s = [...String(obj.internal)]; s[Number(args[0])] = String(args[1])[0]; obj.internal = s.join(''); return null; }
        }
      }

      // Generic object field access
      if (method === 'toString') return jToString(obj);
      if (method === 'equals') return obj === args[0];
      if (method === 'hashCode') return 0;

      // Try user-defined method on this object's class (e.g. Node.display())
      const qualifiedMethod = this.methods.get(`${obj.className}.${method}`);
      const plainMethod = this.methods.get(method);
      const m = qualifiedMethod ?? plainMethod;
      if (m) {
        // Push the object as `this` so the method can access fields
        this.thisStack.push(obj);
        const result = this.execMethod(m, args);
        this.thisStack.pop();
        this.recordStep(line, `${objName}.${method}(${args.map(jToString).join(', ')}) → ${jToString(result)}`);
        return result;
      }
    }

    // Null-safe
    return null;
  }

  private assign(target: ASTNode, val: JVal) {
    if (target.kind === 'IdentExpr') {
      this.setVar(target.name, val);
    } else if (target.kind === 'IndexExpr') {
      const arr = this.evalExpr(target.obj);
      const idx = Number(this.evalExpr(target.index));
      if (isArray(arr)) {
        arr.data[idx] = val;
        const arrName = target.obj.kind === 'IdentExpr' ? target.obj.name : undefined;
        if (arrName) this.addTempHighlight(arrName, idx);
        this.recordStep(target.line, `${arrName ?? '?'}[${idx}] = ${jToString(val)}`, undefined, undefined, arrName ? { name: arrName, idx } : undefined);
      } else if (isObject(arr) && ['ArrayList', 'LinkedList'].includes(arr.className)) {
        (arr.internal as JVal[])[idx] = val;
        const arrName = target.obj.kind === 'IdentExpr' ? target.obj.name : undefined;
        if (arrName) this.addTempHighlight(arrName, idx);
        this.recordStep(target.line, `${arrName ?? '?'}[${idx}] = ${jToString(val)}`, undefined, undefined, arrName ? { name: arrName, idx } : undefined);
      }
    } else if (target.kind === 'FieldAccessExpr') {
      // Handle `this.field = val` inside constructors/methods
      if (target.obj.kind === 'IdentExpr' && target.obj.name === 'this') {
        const self = this.thisStack[this.thisStack.length - 1];
        if (self) {
          self.fields.set(target.field, val);
          this.recordStep(target.line, `this.${target.field} = ${jToString(val)}`);
        }
        return;
      }
      const obj = this.evalExpr(target.obj);
      if (isObject(obj)) {
        obj.fields.set(target.field, val);
        // Build a readable description for chained field access
        const objDesc = target.obj.kind === 'IdentExpr' ? target.obj.name : '...';
        this.recordStep(target.line, `${objDesc}.${target.field} = ${jToString(val)}`);
      }
    }
  }

  private assignDesc(target: ASTNode, val: JVal): string | null {
    if (target.kind === 'IdentExpr') return `${target.name} = ${jToString(val)}`;
    if (target.kind === 'IndexExpr' && target.obj.kind === 'IdentExpr') return `${target.obj.name}[...] = ${jToString(val)}`;
    if (target.kind === 'FieldAccessExpr') return `${target.field} = ${jToString(val)}`;
    return null;
  }

  private exprDesc(node: ASTNode): string {
    if (!node) return '?';
    switch (node.kind) {
      case 'LiteralExpr': return jToString(node.value as JVal);
      case 'IdentExpr': return node.name;
      case 'BinaryExpr': return `${this.exprDesc(node.left)} ${this.opStr(node.op)} ${this.exprDesc(node.right)}`;
      case 'UnaryExpr': return node.prefix ? `${node.op}${this.exprDesc(node.operand)}` : `${this.exprDesc(node.operand)}${node.op}`;
      case 'FieldAccessExpr': return `${this.exprDesc(node.obj)}.${node.field}`;
      case 'IndexExpr': return `${this.exprDesc(node.obj)}[${this.exprDesc(node.index)}]`;
      case 'MethodCallExpr': return `${this.exprDesc(node.obj)}.${node.method}(...)`;
      default: return '...';
    }
  }

  private opStr(op: string): string {
    const m: Record<string, string> = {
      'PLUS': '+', 'MINUS': '-', 'STAR': '*', 'SLASH': '/', 'PCT': '%',
      'EQ_EQ': '==', 'NEQ': '!=', 'LT': '<', 'LTE': '<=', 'GT': '>', 'GTE': '>=',
      'AND': '&&', 'OR': '||', 'AMP': '&', 'PIPE': '|', 'XOR': '^',
      'SHL': '<<', 'SHR': '>>',
    };
    return m[op] ?? op;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface VisualizationStep {
  line: number;
  description: string;
  nodes: VisNode[];
  edges: VisEdge[];
  variables: Record<string, string>;
  consoleOutput?: string;
  highlightNodes: string[];
  // Rich data for new canvas renderer
  arrays: ExecStep['arrays'];
  changedVar?: string;
}

export interface VisNode {
  id: string;
  value: string;
  x: number;
  y: number;
  color?: string;
  highlighted?: boolean;
  label?: string;
}

export interface VisEdge {
  from: string;
  to: string;
  label?: string;
}

function layoutArray(data: JVal[], name: string, yOffset: number, highlightIdx: number[], maxW = 700): { nodes: VisNode[]; edges: VisEdge[] } {
  const n = data.length;
  if (n === 0) return { nodes: [{ id: `${name}_empty`, value: '[]', x: 200, y: yOffset, color: '#334155' }], edges: [] };
  const spacing = Math.min(85, (maxW - 40) / Math.max(n, 1));
  const nodes: VisNode[] = data.map((v, i) => ({
    id: `${name}_${i}`,
    value: String(v),
    x: 30 + i * spacing,
    y: yOffset,
    highlighted: highlightIdx.includes(i),
    color: highlightIdx.includes(i) ? '#22c55e' : undefined,
    label: String(i),
  }));
  return { nodes, edges: [] };
}

function layoutStack(data: JVal[], name: string, maxH = 280): { nodes: VisNode[]; edges: VisEdge[] } {
  const n = Math.min(data.length, 8);
  const itemH = Math.min(50, (maxH - 40) / Math.max(n, 1));
  const nodes: VisNode[] = [];
  for (let i = 0; i < n; i++) {
    const v = data[data.length - 1 - i];
    nodes.push({
      id: `${name}_${i}`,
      value: String(v),
      x: 120,
      y: 40 + i * itemH,
      highlighted: i === 0,
      color: i === 0 ? '#22c55e' : undefined,
      label: i === 0 ? 'TOP' : undefined,
    });
  }
  return { nodes, edges: [] };
}

function layoutLinkedList(data: JVal[], name: string, yOff = 160): { nodes: VisNode[]; edges: VisEdge[] } {
  const n = Math.min(data.length, 9);
  const spacing = Math.min(100, 660 / Math.max(n, 1));
  const nodes: VisNode[] = data.slice(0, n).map((v, i) => ({
    id: `${name}_${i}`,
    value: String(v),
    x: 50 + i * spacing,
    y: yOff,
    highlighted: i === 0,
    color: i === 0 ? '#22c55e' : undefined,
    label: i === 0 ? 'head' : undefined,
  }));
  const edges: VisEdge[] = nodes.slice(0, -1).map((_, i) => ({ from: `${name}_${i}`, to: `${name}_${i + 1}` }));
  return { nodes, edges };
}

function layoutMap(data: JVal[], name: string): { nodes: VisNode[]; edges: VisEdge[] } {
  const n = Math.min(data.length, 8);
  const cols = Math.min(4, n);
  const nodes: VisNode[] = data.slice(0, n).map((v, i) => ({
    id: `${name}_${i}`,
    value: String(v),
    x: 50 + (i % cols) * 160,
    y: 60 + Math.floor(i / cols) * 100,
    color: '#3b82f6',
  }));
  return { nodes, edges: [] };
}

export function interpretJava(code: string): { steps: VisualizationStep[]; errors: string[] } {
  const interp = new Interpreter();
  const { steps: execSteps, errors } = interp.interpret(code);

  if (execSteps.length === 0) {
    return { steps: [], errors: errors.length ? errors : ['No executable statements found. Try adding variables, loops, or data structure operations.'] };
  }

  const visSteps: VisualizationStep[] = execSteps.map((step, stepIdx) => {
    const vars: Record<string, string> = {};
    for (const [k, v] of step.vars) {
      if (!isArray(v as JVal) && !isObject(v as JVal)) {
        vars[k] = jToString(v as JVal);
      }
    }

    // Build visualization nodes/edges from data structures
    let allNodes: VisNode[] = [];
    let allEdges: VisEdge[] = [];
    const highlightNodes: string[] = [];

    const structs = step.arrays;

    if (structs.length === 0) {
      // Show variable cloud
      const varEntries = Object.entries(vars).filter(([, v]) => v !== 'null' && v !== '0' || stepIdx > 0);
      if (varEntries.length > 0) {
        allNodes = varEntries.slice(0, 8).map(([k, v], i) => ({
          id: `v_${i}`,
          value: `${k}=${v}`,
          x: 60 + (i % 4) * 170,
          y: 80 + Math.floor(i / 4) * 110,
          color: '#3b82f6',
        }));
      }
    } else {
      // Lay out data structures
      let yOffset = 50;
      const totalStructs = structs.length;
      const heightPerStruct = Math.floor(280 / totalStructs);

      for (const s of structs) {
        let result: { nodes: VisNode[]; edges: VisEdge[] };

        if (s.type === 'array' || s.type === 'list' || s.type === 'set') {
          result = layoutArray(s.data, s.name, yOffset + heightPerStruct / 2, s.highlightIdx, 680);
        } else if (s.type === 'stack') {
          result = layoutStack(s.data, s.name, heightPerStruct);
        } else if (s.type === 'linkedlist') {
          result = layoutLinkedList(s.data, s.name, yOffset + heightPerStruct / 2);
        } else if (s.type === 'map') {
          result = layoutMap(s.data, s.name);
        } else {
          result = layoutArray(s.data, s.name, yOffset + heightPerStruct / 2, s.highlightIdx);
        }

        // Add name label
        if (totalStructs > 1) {
          allNodes.push({
            id: `label_${s.name}`,
            value: s.name,
            x: 0,
            y: yOffset + heightPerStruct / 2,
            color: '#334155',
            label: s.type,
          });
        }

        allNodes.push(...result.nodes);
        allEdges.push(...result.edges);

        for (const n of result.nodes) {
          if (n.highlighted) highlightNodes.push(n.id);
        }

        yOffset += heightPerStruct;
      }
    }

    return {
      line: step.line,
      description: step.description,
      nodes: allNodes,
      edges: allEdges,
      variables: vars,
      consoleOutput: step.consoleOutput,
      highlightNodes,
      arrays: step.arrays,
      changedVar: step.changedVar,
    };
  });

  return { steps: visSteps, errors };
}
