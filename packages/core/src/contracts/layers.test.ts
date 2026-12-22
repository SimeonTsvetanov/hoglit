// This file is checked by the compiler (`pnpm typecheck`): the assertions compare types and do nothing when they run.
import type { LayerName, ModuleId, NeededModuleId } from "@app/core/contracts";
import { describe, expectTypeOf, it } from "vitest";

/** The layers in which a module of the given layer may find its needs. */
type MayNeed<From extends LayerName> = {
  [To in LayerName]: ModuleId<To> extends NeededModuleId<From> ? To : never;
}[LayerName];

describe("module ids", () => {
  it("begin with a layer and a dot", () => {
    expectTypeOf<"core.text">().toExtend<ModuleId>();
    expectTypeOf<"cores.text">().not.toExtend<ModuleId>();
    expectTypeOf<"coretext">().not.toExtend<ModuleId>();
  });
});

describe("which layer may need which (docs/PLAN.md §2)", () => {
  it("never points upwards, from one feature to another, or from the server into the app", () => {
    expectTypeOf<MayNeed<"core">>().toEqualTypeOf<"core">();
    expectTypeOf<MayNeed<"platform">>().toEqualTypeOf<"core" | "platform">();
    expectTypeOf<MayNeed<"engine">>().toEqualTypeOf<"core" | "platform" | "engine">();
    expectTypeOf<MayNeed<"shell">>().toEqualTypeOf<"core" | "platform" | "engine" | "shell">();
    expectTypeOf<MayNeed<"feature">>().toEqualTypeOf<"core" | "platform" | "engine" | "shell">();
    expectTypeOf<MayNeed<"edge">>().toEqualTypeOf<"core">();
  });
});
