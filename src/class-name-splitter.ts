import { Ast, type AstNode, type StringLiteral } from "./ast.ts";

/**
 * Splits class strings longer than `width` into several `cn` arguments.
 *
 **/

export class ClassNameSplitter {
  private static readonly functionName = "cn";
  private static readonly attributeName = "className";

  private static readonly escape = /\\|&#?\w+;/;

  private readonly width: number;

  constructor(width: number) {
    this.width = width;
  }

  split(program: unknown): void {
    if (!Ast.isNode(program)) return;
    this.visit(program, this.importsFunction(program));
  }

  private visit(node: AstNode, canWrap: boolean): void {
    if (node.type === "CallExpression") this.splitArguments(node);
    if (node.type === "JSXAttribute" && canWrap) this.wrapAttribute(node);

    for (const value of Object.values(node)) {
      for (const child of Ast.nodesIn(value)) this.visit(child, canWrap);
    }
  }

  /** `cn("long")` becomes `cn("lo", "ng")`. */
  private splitArguments(call: AstNode): void {
    if (!Ast.isNamed(call["callee"], ClassNameSplitter.functionName)) return;
    if (!Array.isArray(call["arguments"])) return;

    call["arguments"] = call["arguments"].flatMap((argument: unknown) =>
      Ast.isString(argument) ? this.pieces(argument) : [argument],
    );
  }

  /** `className="long"` becomes `className={cn("lo", "ng")}`. */
  private wrapAttribute(attribute: AstNode): void {
    if (!Ast.isNamed(attribute["name"], ClassNameSplitter.attributeName)) {
      return;
    }
    const value = attribute["value"];
    const literal =
      Ast.isNode(value) && value.type === "JSXExpressionContainer"
        ? value["expression"]
        : value;
    if (!Ast.isString(literal)) return;

    const pieces = this.pieces(literal);
    if (pieces.length === 1) return;

    const { range, loc } = literal;
    attribute["value"] = {
      type: "JSXExpressionContainer",
      range,
      loc,
      expression: {
        type: "CallExpression",
        range,
        loc,
        optional: false,
        callee: {
          type: "Identifier",
          name: ClassNameSplitter.functionName,
          range: [range[0], range[0]],
          loc,
        },
        arguments: pieces,
      },
    };
  }

  private pieces(literal: StringLiteral): StringLiteral[] {
    if (literal.value.length <= this.width) return [literal];
    if (ClassNameSplitter.escape.test(literal.value)) return [literal];

    const lines = this.lines(literal.value);
    const quote = literal.raw.charAt(0);
    const [start, end] = literal.range;

    return lines.map((value, index) => ({
      ...literal,
      value,
      raw: quote + value + quote,
      range: [start, index === lines.length - 1 ? end : start],
    }));
  }

  private lines(classNames: string): string[] {
    const lines: string[] = [];
    for (const className of classNames.split(/\s+/).filter(Boolean)) {
      const line = lines.at(-1);
      if (line && line.length + 1 + className.length <= this.width) {
        lines[lines.length - 1] = `${line} ${className}`;
      } else {
        lines.push(className);
      }
    }
    return lines;
  }

  private importsFunction(program: AstNode): boolean {
    return Ast.nodesIn(program["body"])
      .filter((statement) => statement.type === "ImportDeclaration")
      .flatMap((statement) => Ast.nodesIn(statement["specifiers"]))
      .some((specifier) =>
        Ast.isNamed(specifier["local"], ClassNameSplitter.functionName),
      );
  }
}
