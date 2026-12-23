import { describe, expect, it } from "vitest";
import { parseSource } from "../structure/repository.ts";
import { listExports } from "./exports.ts";

/** Returns the names a file exports, each with whether it is explained. */
function explain(text: string): Readonly<Record<string, boolean | undefined>> {
  return Object.fromEntries(
    listExports(parseSource("a.ts", text)).map(({ name, isExplained }) => [name, isExplained]),
  );
}

describe("listExports", () => {
  it.each([
    "export function a() {}",
    "export async function a() {}",
    "export const a = 1;",
    "export class a {}",
    "export abstract class a {}",
    "export interface a {}",
    "export type a = 1;",
    "export enum a {}",
    "export const { b: { a } } = c;",
    "export const [, a] = c;",
  ])("sees whether %s is explained", (declaration) => {
    expect(explain(declaration)).toEqual({ a: false });
    expect(explain(`// A comment.\n${declaration}`)).toEqual({ a: false });
    expect(explain(`/** */\n${declaration}`)).toEqual({ a: false });
    expect(explain(`/** @internal */\n${declaration}`)).toEqual({ a: false });
    expect(explain(`/** What it is. */\n${declaration}`)).toEqual({ a: true });
  });

  it("finds what a list exports where the file declares it", () => {
    expect(explain("/** One. */\nconst a = 1;\nconst b = 2;\nexport { a, b as c };")).toEqual({
      a: true,
      c: false,
    });
  });

  it.each([
    { form: 'export { a } from "./a.ts";' },
    { form: 'export type { a } from "./a.ts";' },
    { form: 'import { a } from "./a.ts";\nexport { a };' },
  ])("leaves $form to the file that declares it", ({ form }) => {
    expect(explain(form)).toEqual({ a: undefined });
  });

  it("asks for one sentence when a name is declared several times", () => {
    const overload = "export function a(b: 1): 1;\nexport function a(b: 2): 2;";

    expect(explain(overload)).toEqual({ a: false });
    expect(explain(`/** One or two. */\n${overload}`)).toEqual({ a: true });
  });

  it("does not list what stays inside the file", () => {
    expect(explain("const a = 1;\nexport {};\nexport default a;")).toEqual({});
  });

  it("lists a default export that declares a name, and no export with a star", () => {
    expect(explain("export default function a() {}")).toEqual({ a: false });
    expect(explain('export * from "./a.ts";\nexport * as b from "./b.ts";')).toEqual({});
  });

  it.each([
    { form: "export const a = 1;", isType: false },
    { form: "export interface a {}", isType: true },
    { form: 'export { type a } from "./a.ts";', isType: true },
    { form: 'export type { a } from "./a.ts";', isType: true },
    { form: "export const a = 1;\nexport type a = 1;", isType: false },
  ])("knows whether $form is a type: $isType", ({ form, isType }) => {
    expect(listExports(parseSource("a.ts", form))).toMatchObject([{ name: "a", isType }]);
  });
});
