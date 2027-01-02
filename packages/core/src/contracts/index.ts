// The door of core.contracts, imported as "@app/core/contracts": what every layer agrees on.
export { charactersOf, firstNameInZip } from "./beginning.ts";
export { FIRST_BYTES } from "./book-file.ts";
export type { BookFile, Bytes, FilePlace } from "./book-file.ts";
export type {
  BookOpener,
  FileOpener,
  GatheredFile,
  NamedFile,
  KnowsFile,
  OpensBooks,
  SoundBook,
  SoundOpener,
} from "./book-opener.ts";
export type { ListenerOf, ModuleContext, SendEvent } from "./context.ts";
export { EDITION_FIELDS } from "./edition.ts";
export type {
  ChapterLength,
  ContentsEntry,
  Edition,
  Outline,
  Recording,
  RecordingChapter,
  RecordingPart,
  TextPoint,
} from "./edition.ts";
export { APP_LANGUAGES, ERROR_CODES, errorWordKeys, VALUES_IN_WORDS } from "./errors.ts";
export type { AppLanguage, ErrorCode, PlainErrorCode, SentenceValues } from "./errors.ts";
export { EVENTS } from "./events.ts";
export type { EventName, EventPayload } from "./events.ts";
export { INTERNAL_ID } from "./internal-id.ts";
export type { KitCheck } from "./kit.ts";
export type { LayerName, ModuleId, NeededModuleId } from "./layers.ts";
export { locatorField } from "./locator.ts";
export type { Locator } from "./locator.ts";
export { defineModule } from "./manifest.ts";
// Every manifest type is exported, although ManifestOf covers them: the compiler writes these names into the declaration
// files of the modules that call defineModule, and stops with TS2883 when it cannot reach one.
export type {
  CoreManifest,
  EdgeManifest,
  EngineManifest,
  FeatureManifest,
  HeardEvents,
  LoadPart,
  ManifestOf,
  MenuEntry,
  ModuleManifest,
  PlatformManifest,
  PublicWords,
  SettingsEntry,
  ShellManifest,
  SwitchedOff,
  SwitchName,
  Wave,
} from "./manifest.ts";
export { coreContracts } from "./module.ts";
export type { ChapterText, PageMark, SelectedText, TextSpan } from "./page-marks.ts";
export type {
  OpenPages,
  PageDress,
  PageFont,
  PageFontFile,
  PageRenderer,
  PagesOptions,
  PagesShown,
  PictureGlass,
  PlaceStart,
  TappedLink,
  TappedPicture,
  TurnWay,
} from "./page-renderer.ts";
export { MENU_GROUPS, SETTINGS_PLACES } from "./places.ts";
export type { MenuPlace, SettingsPlace } from "./places.ts";
export { measurePicture } from "./picture-size.ts";
export { definePort } from "./port.ts";
export type { BoundBody, Port } from "./port.ts";
export { privacyPath } from "./privacy-path.ts";
export { type TextPage, textPagePath } from "./text-page-path.ts";
export type { ChapterDocument, FixedPages, PageRoom, Picture, Publication } from "./publication.ts";
export { defineFact, defineRecord } from "./record.ts";
export type { FactKind, RecordKind, Stored, StoredRecord } from "./record.ts";
export type { Failure, Result } from "./result.ts";
export { SESSION_FIELDS } from "./session.ts";
export type { Session, SessionMode } from "./session.ts";
export { filledTextField, refusalOf, wholeNumberField } from "./stored-fields.ts";
export type { SchemasOf, StoredField } from "./stored-fields.ts";
export { createSubscribers } from "./subscribers.ts";
export type { Subscribers } from "./subscribers.ts";
export { defineWords } from "./words.ts";
export type { WordFile, WordFiles } from "./words.ts";
