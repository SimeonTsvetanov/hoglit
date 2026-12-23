// Features that nothing here draws, for the Node tests of what may be open. Those with screens to look at stand in
// made-up-features.tsx.
import { defineModule, type FeatureManifest } from "@app/core/contracts";

const text = () => Promise.resolve({ default: { "public.sentence": "Made up" } });

/** Makes a feature with these slots. It is always on, unless the test says otherwise. */
export function featureWith(
  id: FeatureManifest["id"],
  slots: FeatureManifest["slots"],
  switchedOff: FeatureManifest["switchedOff"] = "never",
): FeatureManifest {
  return defineModule({
    id,
    wave: 1,
    what: "Made up for a test",
    needs: [],
    switchedOff,
    emits: [],
    hears: {},
    slots,
    words: { en: text, bg: text },
    publicWords: { sentence: "public.sentence", questions: [] },
  });
}
