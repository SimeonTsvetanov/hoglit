// Made-up modules for the tests of the registry, and a start that needs only what a test is about. For tests only.
import {
  defineModule,
  type EngineManifest,
  type FeatureManifest,
  type ModuleId,
  type PlatformManifest,
  type ShellManifest,
} from "@app/core/contracts";
import { type Registry, type RegistryOptions, startRegistry } from "../index.ts";

/** What a test may say about a module: everything except the id. */
type Own<Manifest> = Partial<Omit<Manifest, "id">>;

const COMMON = {
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: "never",
  emits: [],
  hears: {},
} as const;

/** Makes a platform module that needs nothing, unless the test says otherwise. */
export function platformModule(
  id: ModuleId<"platform">,
  own: Own<PlatformManifest> = {},
): PlatformManifest {
  return defineModule({ id, ...COMMON, ...own });
}

/** Makes an engine that needs and opens nothing, unless the test says otherwise. */
export function engineModule(
  id: ModuleId<"engine">,
  own: Own<EngineManifest> = {},
): EngineManifest {
  return defineModule({ id, ...COMMON, publicWords: "none", ...own });
}

/** Makes a shell module that needs nothing, unless the test says otherwise. */
export function shellModule(id: ModuleId<"shell">, own: Own<ShellManifest> = {}): ShellManifest {
  return defineModule({ id, ...COMMON, ...own });
}

/** Makes a feature that needs and shows nothing, unless the test says otherwise. */
export function featureModule(
  id: ModuleId<"feature">,
  own: Own<FeatureManifest> = {},
): FeatureManifest {
  const text = () => Promise.resolve({ default: { "public.sentence": "Made up" } });
  const words = { en: text, bg: text };
  const publicWords = { sentence: "public.sentence", questions: [] };
  return defineModule({ id, ...COMMON, slots: {}, words, publicWords, ...own });
}

/** Starts a registry with no module, no body and every switch on, unless the test says otherwise. */
export function startWith(own: Partial<RegistryOptions>): Registry {
  return startRegistry({
    modules: [],
    bodies: [],
    dormant: new Set(),
    hasPro: true,
    personalOff: new Set(),
    savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
    ...own,
  });
}
