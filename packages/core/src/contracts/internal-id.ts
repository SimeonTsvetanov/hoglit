// The one permanent name of the app inside devices and files. The brand name can change; this cannot.

/**
 * Names the storage, the backup files and the Android package. Never shown to readers.
 *
 * Small letters and digits, a letter first: the only form that all three places accept. After the first public build a
 * change would leave every reader with an empty library (`docs/DECISIONS.md`, 2026-12-23).
 */
export const INTERNAL_ID = "pagenest";
