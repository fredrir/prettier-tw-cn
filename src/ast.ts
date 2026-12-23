export interface AstNode {
  type: string;
  range: [number, number];
  [key: string]: unknown;
}

export interface StringLiteral extends AstNode {
  value: string;
  raw: string;
}

export class Ast {
  static isNode(value: unknown): value is AstNode {
    return (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      typeof value.type === "string" &&
      "range" in value
    );
  }

  static isString(value: unknown): value is StringLiteral {
    return (
      Ast.isNode(value) &&
      value.type === "Literal" &&
      typeof value["value"] === "string" &&
      typeof value["raw"] === "string"
    );
  }

  static isNamed(value: unknown, name: string): boolean {
    return Ast.isNode(value) && value["name"] === name;
  }

  static nodesIn(value: unknown): AstNode[] {
    return (Array.isArray(value) ? value : [value]).filter(Ast.isNode);
  }
}
