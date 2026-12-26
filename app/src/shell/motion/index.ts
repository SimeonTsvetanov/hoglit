// The door of shell.motion.
export {
  type CarriedWay,
  carryCover,
  dropCover,
  type Flight,
  type FlightScreen,
  type FlightTarget,
  isCoverOnWay,
  landCover,
  type Landing,
  leaveSound,
  type Lift,
  liftCover,
  openCover,
  playFlightsWith,
  playLandingsWith,
  type SoundStage,
  startSound,
} from "./flight.ts";
export { shellMotion } from "./module.ts";
export { type Movement, startMovement } from "./movement.ts";
export { CountedUp } from "./ui/counted-up.tsx";
export { expectRecordings, recordingsExpected } from "./recordings-expected.ts";
