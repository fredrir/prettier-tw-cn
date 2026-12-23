import type { Parser, ParserOptions, SupportOption } from "prettier";
import { parsers as prettierParsers } from "prettier/plugins/typescript";

import { ClassNameSplitter } from "./class-name-splitter.ts";

export interface TwCnOptions {
  /**
   * Longest class string, in characters, before it is split into `cn` arguments.
   *
   * Default: 100
   */
  classNameWidth?: number;
}

const defaultWidth = 100;

export const options: Record<keyof TwCnOptions, SupportOption> = {
  classNameWidth: {
    type: "int",
    category: "Tailwind CSS",
    default: defaultWidth,
    range: { start: 1, end: Infinity, step: 1 },
    description:
      "Longest class string, in characters, before it is split into cn arguments.",
  },
};

async function previousParser({ plugins }: ParserOptions): Promise<Parser> {
  const candidates = plugins.flatMap((plugin) => {
    if (typeof plugin === "string" || plugin instanceof URL) return [];
    const candidate = plugin.parsers?.["typescript"];
    return candidate ? [candidate] : [];
  });
  const previous = candidates[candidates.indexOf(typescript) - 1];
  return previous ? loadParser(previous) : prettierParsers.typescript;
}

async function loadParser(
  parser: Parser | (() => Promise<Parser>),
): Promise<Parser> {
  return typeof parser === "function" ? parser() : parser;
}

const typescript: Parser = {
  ...prettierParsers.typescript,

  async preprocess(text, parserOptions) {
    const parser = await previousParser(parserOptions);
    return parser.preprocess?.(text, parserOptions) ?? text;
  },

  async parse(text, parserOptions: ParserOptions & TwCnOptions) {
    const parser = await previousParser(parserOptions);
    const ast: unknown = await parser.parse(text, parserOptions);
    const width = parserOptions.classNameWidth ?? defaultWidth;
    new ClassNameSplitter(width).split(ast);
    return ast;
  },
};

export const parsers: Record<"typescript", Parser> = { typescript };
