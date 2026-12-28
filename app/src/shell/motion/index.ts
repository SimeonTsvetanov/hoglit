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
  landInPlayer,
  type Landing,
  leaveSound,
  type Lift,
  liftCover,
  openCover,
  playFlightsWith,
  playLandingsWith,
} from "./flight.ts";
export { shellMotion } from "./module.ts";
export { farFromTop, glideToTop } from "./glide-to-top.ts";
export { type Movement, startMovement } from "./movement.ts";
export { endStart, endStartInTime, isStartOn, type StartScene, takeStart } from "./start-scene.ts";
export { CountedUp } from "./ui/counted-up.tsx";
export { expectRecordings, recordingsExpected } from "./recordings-expected.ts";
