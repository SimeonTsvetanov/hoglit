// The way of the sound through the browser's own tools (Web Audio), where it can be measured and made louder. It is built only
// for a listener who has asked for one of the two: without it the element plays by itself, which is sure to go on while the
// screen is off. An element that was led through it once cannot leave it any more.

/** What `measure` looks at: about a hundredth of a second. */
const MOMENT_SAMPLES = 512;

/** Lifts what is quiet and leaves what is loud nearly as it is. */
const EVEN_OUT = { threshold: -24, knee: 12, ratio: 4, attack: 0.003, release: 0.25 } as const;
/** Stops what would be too loud for the loudspeaker. */
const LIMIT = { threshold: -3, knee: 0, ratio: 20, attack: 0.003, release: 0.25 } as const;
/** By so many decibels the browser lifts a quiet sound that goes through the two, without being asked. Measured. */
const LIFTED_ANYWAY = 9.9;

/** The way of one element. */
export interface SoundPath {
  /** How loud it is at this moment, from 0 to 1, before it is made louder. */
  readonly measure: () => number;
  /** Lifts a quiet voice by so many decibels. 0 leaves the sound as it is. */
  readonly lift: (decibels: number) => void;
  /** Lets the sound through. A browser holds it back until a tap, and a phone after a call. */
  readonly open: () => void;
  readonly close: () => void;
}

/** Leads the sound of an element through the way. */
export function leadSound(sound: HTMLAudioElement): SoundPath {
  const context = new AudioContext();
  const source = context.createMediaElementSource(sound);
  const meter = new AnalyserNode(context, { fftSize: MOMENT_SAMPLES });
  const even = new DynamicsCompressorNode(context, EVEN_OUT);
  const gain = new GainNode(context);
  const limit = new DynamicsCompressorNode(context, LIMIT);
  const samples = new Float32Array(MOMENT_SAMPLES);
  source.connect(meter);
  source.connect(context.destination);
  even.connect(gain).connect(limit).connect(context.destination);
  let isLifted = false;
  return {
    measure: () => {
      meter.getFloatTimeDomainData(samples);
      return Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
    },
    lift: (decibels) => {
      gain.gain.value = 10 ** ((decibels - LIFTED_ANYWAY) / 20);
      if (isLifted === decibels > 0) return;
      isLifted = decibels > 0;
      source.disconnect(isLifted ? context.destination : even);
      source.connect(isLifted ? even : context.destination);
    },
    open: () => {
      void context.resume();
    },
    close: () => {
      void context.close();
    },
  };
}
