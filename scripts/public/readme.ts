// The head of README.md: the one part of it that repeats facts.
import type { AppFacts } from "../../app.config.ts";
import { markdownBlock, putBlock } from "../generate/parts.ts";
import { renderBullets } from "../shared/markdown.ts";
import { listPlatforms } from "./get-the-app.ts";
import type { FilledTexts } from "./texts.ts";

/** The file at the root that carries the block. */
export const README = "README.md";

/** Returns README.md with its head made from the facts. All that people wrote below it stays. */
export function putReadmeHead(readme: string, facts: AppFacts, texts: FilledTexts): string {
  const platforms = renderBullets(listPlatforms(facts, texts));
  const body = [`# ${facts.name}`, texts.description, platforms].join("\n\n");
  return putBlock(README, readme, markdownBlock("about", `\n${body}\n`));
}
