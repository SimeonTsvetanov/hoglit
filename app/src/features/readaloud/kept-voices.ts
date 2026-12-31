// Which voice reads each language, and how fast: what the reader has chosen, and what the device has.
import type { ModuleContext } from "@app/core/contracts";
import { READING_VOICE } from "@app/core/library";
import { chooseVoice, voicesFor } from "@app/engines/speech";
import { saveChoice, storagePort } from "@app/platform/storage";
import { type MoreVoices, type Voice, voicePort } from "@app/platform/voice";

/** What is chosen for one language. */
interface Choice {
  readonly voiceId?: string | undefined;
  readonly speed: number;
}

/** The language without its country. "und" is the tag for one that nobody has named. */
function keyOf(language: string): string {
  const [key = ""] = language.toLowerCase().split(/[-_]/);
  return key === "" ? "und" : key;
}

/** The voices of the device with the choices of the reader. */
export class KeptVoices {
  readonly #context: ModuleContext;
  #voices: readonly Voice[];
  readonly #choices: Map<string, Choice>;

  constructor(
    context: ModuleContext,
    voices: readonly Voice[],
    choices: ReadonlyMap<string, Choice>,
  ) {
    this.#context = context;
    this.#voices = voices;
    this.#choices = new Map(choices);
  }

  /** Whether the app can open the place of the device where a voice is added. */
  get canAdd(): boolean {
    return this.#context.bodyOf(voicePort).openSettings !== undefined;
  }

  /** Leads there. What was added is known after `lookAgain`. */
  async openSettings(): Promise<void> {
    await this.#context.bodyOf(voicePort).openSettings?.();
  }

  /** Voices of our own, which can be fetched, for a language that they speak. */
  moreFor(language: string): MoreVoices | undefined {
    const { more } = this.#context.bodyOf(voicePort);
    return more && voicesFor(language, more.voices).length > 0 ? more : undefined;
  }

  /** Asks the device for its voices once more. */
  async lookAgain(): Promise<void> {
    this.#voices = await this.#context.bodyOf(voicePort).voices();
  }

  /** Returns those that can read a language. */
  voicesFor(language: string): readonly Voice[] {
    return voicesFor(language, this.#voices);
  }

  speedFor(language: string): number {
    return this.#choices.get(keyOf(language))?.speed ?? 1;
  }

  /** Returns who reads a language, or nothing when no voice of the device can. */
  voiceFor(language: string): Voice | undefined {
    const chosenId = this.#choices.get(keyOf(language))?.voiceId;
    return chooseVoice(language, { voices: this.#voices, chosenId });
  }

  /** Chooses the first of these, unless the reader has chosen one of them before. */
  prefer(language: string, voices: readonly Voice[]): void {
    const chosenId = this.#choices.get(keyOf(language))?.voiceId;
    const [first] = voices;
    if (first === undefined || voices.some(({ id }) => id === chosenId)) return;
    this.choose(language, { voiceId: first.id });
  }

  /** Keeps a choice. Whether the storage takes it or not, it holds until the book is closed. */
  choose(language: string, change: Partial<Choice>): void {
    const id = keyOf(language);
    const choice = { speed: 1, ...this.#choices.get(id), ...change };
    this.#choices.set(id, choice);
    void saveChoice(this.#context.bodyOf(storagePort), {
      kind: READING_VOICE,
      id,
      fields: () => choice,
    });
  }
}

/** Asks the device for its voices, and the storage for the choices. A choice that cannot be read is as one that was never made. */
export async function loadVoices(context: ModuleContext): Promise<KeptVoices> {
  const [voices, kept] = await Promise.all([
    context.bodyOf(voicePort).voices(),
    context.bodyOf(storagePort).list(READING_VOICE),
  ]);
  const records = kept.ok ? kept.value.records : [];
  return new KeptVoices(context, voices, new Map(records.map((record) => [record.id, record])));
}
