// Where the files of the six voices come from: one version of each, known by its fingerprint. Who made them, and under which
// licences: app/public/voices/voices.licence.txt.

const VOICES =
  "https://huggingface.co/monydochev/bgmtts3-fast/resolve/110bc7aeb8f8384626adff835c7534cd0ba4c18b/";

/** A file that somebody else has published. */
export interface Source {
  readonly address: string;
  /** Its SHA-256. */
  readonly fingerprint: string;
}

/** The three networks, in their small copies. */
export const NETWORKS = {
  stress: {
    address: `${VOICES}stress_small.onnx`,
    fingerprint: "608529df8a9050bb18e2c2ba586b0d5bc7aa095ad91cf0c470b20d3cfef6f5c8",
  },
  text: {
    address: `${VOICES}text.q8.onnx`,
    fingerprint: "e1b1597c7e5c7dc8714997986f54ca3e9fa1b2b8c925c320777a8cbbbcd02fc5",
  },
  sound: {
    address: `${VOICES}sound.q8.onnx`,
    fingerprint: "8d46cbe972de16e656fe47c2040e491312543a26ad1943247d30c669e6361e49",
  },
} as const satisfies Readonly<Record<string, Source>>;

/** The program of their author, in Python. We take its lists of words, and nothing else. */
export const PROGRAM: Source = {
  address: `${VOICES}bgmtts3_fast-0.2.0-py3-none-any.whl`,
  fingerprint: "0426ca534665e61dacb89273a78bc2ac329a17a52a0de6be7bd53c409086ee29",
};
