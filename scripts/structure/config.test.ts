import { describe, expect, it } from "vitest";
import { LAYER_NAMES, parseConfig } from "./config.ts";

const LAYERS = LAYER_NAMES.map((name) => ({ name, path: `src/${name}`, mayImport: [] }));
const VALID = { layers: LAYERS, noLayer: ["scripts"], entries: ["src/main.ts"], documents: {} };

/** The valid settings with one layer changed. */
function withLayer(change: object): object {
  return { ...VALID, layers: [{ ...LAYERS[0], ...change }, ...LAYERS.slice(1)] };
}

describe("parseConfig", () => {
  it("returns the settings", () => {
    const text = JSON.stringify({
      ...withLayer({ mayImport: ["edge"] }),
      documents: { "AGENTS.md": 60 },
    });

    const config = parseConfig(text);

    expect(config.layers[0]).toEqual({
      name: "core",
      path: "src/core",
      mayImport: ["edge"],
    });
    expect(config.noLayer).toEqual(["scripts"]);
    expect(config.entries).toEqual(["src/main.ts"]);
    expect(config.documents).toEqual(new Map([["AGENTS.md", 60]]));
  });

  it.each([
    {
      name: "an unknown key",
      config: { ...VALID, layer: [] },
      message: 'unknown key "layer". The keys are "layers", "noLayer", "entries", "documents"',
    },
    {
      name: "an unknown key of a layer",
      config: withLayer({ mayimport: [] }),
      message: 'layer 1 in "layers" has the unknown key "mayimport"',
    },
    {
      name: "an unknown layer",
      config: withLayer({ name: "engines" }),
      message: '"name" of layer 1 in "layers" says "engines", which is no layer. Use one of "core"',
    },
    {
      name: "an unknown layer among the allowed ones",
      config: withLayer({ mayImport: ["plattform"] }),
      message: '"mayImport" of layer 1 in "layers" says "plattform", which is no layer',
    },
    {
      name: "a layer without a name",
      config: withLayer({ name: undefined }),
      message: "says nothing",
    },
    {
      name: "a missing layer",
      config: { ...VALID, layers: LAYERS.slice(1) },
      message: 'must declare "core" once, it declares it 0 times',
    },
    {
      name: "a layer declared twice",
      config: { ...VALID, layers: [...LAYERS, LAYERS[0]] },
      message: 'must declare "core" once, it declares it 2 times',
    },
    {
      name: "layers that are no list",
      config: { ...VALID, layers: {} },
      message: "must be a list",
    },
    {
      name: "a layer that is a text",
      config: { ...VALID, layers: ["core"] },
      message: "layer 1",
    },
    {
      name: "a layer without its allowed ones",
      config: withLayer({ mayImport: undefined }),
      message: 'needs "mayImport"',
    },
    {
      name: "a missing list",
      config: { ...VALID, entries: undefined },
      message: '"entries" must be',
    },
    {
      name: "a limit that is no number",
      config: { ...VALID, documents: { "AGENTS.md": "60" } },
      message: '"documents" gives "AGENTS.md" "60"',
    },
    {
      name: "a limit that lets no line in",
      config: { ...VALID, documents: { "AGENTS.md": 0 } },
      message: '"documents" gives "AGENTS.md" 0',
    },
    {
      name: "a limit between two numbers",
      config: { ...VALID, documents: { "AGENTS.md": 1.5 } },
      message: '"documents" gives "AGENTS.md" 1.5',
    },
    {
      name: "documents that are a list",
      config: { ...VALID, documents: [] },
      message: '"documents" must be an object',
    },
  ])("refuses $name and says so", ({ config, message }) => {
    expect(() => parseConfig(JSON.stringify(config))).toThrow(message);
  });

  it.each(["", ".", "./src", "/src", "src/", "../src", "src//core", "src/../src"])(
    "refuses the path %j, which would never match",
    (path) => {
      expect(() => parseConfig(JSON.stringify(withLayer({ path })))).toThrow("from the root");
    },
  );
});
