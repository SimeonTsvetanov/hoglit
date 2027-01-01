// The app for tests: the real one, at an address that belongs to nobody.
import { describeApp, type Target } from "../target.ts";

/** What the tests publish. */
export const MADE_UP_TARGET: Target = { ...describeApp(), address: "https://app.example.com/" };
