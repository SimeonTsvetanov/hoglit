// The door of core.companion, imported as "@app/core/companion". What others may use is named here, one by one.
export { ageOf, AGES } from "./ages.ts";
export type { Age } from "./ages.ts";
export { cabinsUpTo, CABINS, isCabinCode, levelOfCabin, nextCabin, stageOf } from "./cabins.ts";
export type { CabinCode, ShipStage } from "./cabins.ts";
export { CLOTHES, clothesOf, isClothesCode, WEAR_PLACES } from "./clothes.ts";
export type { ClothesCode, WearPlace } from "./clothes.ts";
export { FINDS, findsBetween, rarityOfStep, STEPS_BETWEEN, stepsUntil } from "./finds.ts";
export type { FindCode, FindRarity } from "./finds.ts";
export { fullCodeOf } from "./full-codes.ts";
export type { ThingFamily } from "./full-codes.ts";
export {
  FURNITURE,
  FURNITURE_SETS,
  furnitureOf,
  furnitureUpTo,
  isFurnitureCode,
  nextFurniture,
} from "./furniture.ts";
export type { Furniture, FurnitureCode, FurnitureSet } from "./furniture.ts";
export { giftOfLevel, GIFTS, giftsUpTo, holdingOf, isGiftCode, levelOfGift } from "./gifts.ts";
export type { GiftCode, Holding } from "./gifts.ts";
export { GOALS, moodOf, USUAL_GOAL } from "./day.ts";
export type { Lately, Mood } from "./day.ts";
export { joinGrowth } from "./join-growth.ts";
export type { GrowthToJoin } from "./join-growth.ts";
export {
  daysOfLevels,
  LAST_LEVEL,
  levelOf,
  raisedToLevel,
  starsOf,
  unitsToLevel,
  wayToNext,
} from "./levels.ts";
export type { WayToNext } from "./levels.ts";
export { coreCompanion } from "./module.ts";
export { isPaintCode, PAINTS, paintsOf } from "./paints.ts";
export type { PaintCode, PaintMaterial } from "./paints.ts";
export {
  CABIN_COLOURS,
  COMPANION_NAME,
  COMPANION_NAME_ID,
  DAILY_GOAL,
  DAILY_GOAL_ID,
  EARLIER_GROWTH,
  EARLIER_GROWTH_ID,
  OPENED_FINDS,
  OPENED_FINDS_ID,
  OUTFIT,
  OUTFIT_ID,
  REMINDER,
  REMINDER_ID,
  ROOM_THING,
  USUAL_REMINDER,
  VOYAGE,
  VOYAGE_ID,
  WEARS_NOTHING,
} from "./records.ts";
export type {
  CabinColours,
  EarlierGrowth,
  Outfit,
  ReminderChoice,
  RoomThing,
  Voyage,
} from "./records.ts";
export {
  daysToEarn,
  growthOf,
  minutesToEarn,
  NO_GROWTH,
  STEP_MINUTES,
  stepsIn,
  stepsOf,
  unitsOf,
} from "./units.ts";
export type { ActiveTime, Growth } from "./units.ts";
export {
  STEPS_BETWEEN_VISITORS,
  stepsUntilVisitor,
  visitorNow,
  VISITORS,
  visitorsUpTo,
} from "./visitors.ts";
export type { VisitorCode } from "./visitors.ts";
