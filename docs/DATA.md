# DATA — what the app stores

Written by `pnpm generate`; never edited by hand. From the kinds that the built modules export, made with `defineRecord` and `defineFact`. What later waves will store: [`ARCHITECTURE.md`](ARCHITECTURE.md) §5.

Every record also has its `id` and the `version` of its kind. The form of a field is JSON Schema; `{}` means that only the code says more. A field that this version does not know is kept as it is.

## `arrival`

`ARRIVAL` of `shell.import`, version 8 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `name` | always | `{"type":"string"}` |
| `bytes` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `number` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
| `isRefused` | always | `{"type":"boolean"}` |
| `editionId` | may be missing | `{"type":"string","minLength":1}` |

## `book`

`BOOK` of `core.library`, version 4 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `title` | always | `{"type":"string","minLength":1}` |
| `authors` | always | `{"type":"array","items":{"type":"string","minLength":1}}` |
| `series` | may be missing | `{"type":"object","properties":{"name":{"type":"string","minLength":1},"number":{"type":"number"}},"required":["name"]}` |
| `language` | may be missing | `{"type":"string","minLength":1}` |
| `addedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `isOnShelf` | always | `{"type":"boolean"}` |
| `isFinished` | always | `{"type":"boolean"}` |
| `finishedAt` | may be missing | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `wish` | may be missing | `{"type":"object","properties":{"since":{"type":"integer","minimum":0,"maximum":9007199254740991},"place":{"type":"number"}},"required":["since","place"]}` |
| `opinion` | may be missing | `{"type":"object","properties":{"paws":{"type":"integer","minimum":1,"maximum":9007199254740991},"sentence":{"type":"string","minLength":1}}}` |
| `paper` | may be missing | `{"type":"object","properties":{"startedAt":{"type":"integer","minimum":0,"maximum":9007199254740991}}}` |

## `bookListChoice`

`BOOK_LIST_CHOICE` of `core.sync`, version 29 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isKept` | always | `{"type":"boolean"}` |
| `at` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `text` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |

## `bookNumber`

`BOOK_NUMBER` of `core.sessions`, version 29 · a fact: every one is kept, none is changed

| Field | Present | Form |
|---|---|---|
| `standsFor` | always | `{"type":"string","minLength":1}` |

## `cabinColours`

`CABIN_COLOURS` of `core.companion`, version 31 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `wood` | may be missing | `{"type":"string","minLength":1}` |
| `cloth` | may be missing | `{"type":"string","minLength":1}` |

## `companionName`

`COMPANION_NAME` of `core.companion`, version 13 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `name` | always | `{"type":"string","minLength":1}` |

## `dailyGoal`

`DAILY_GOAL` of `core.companion`, version 21 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `minutes` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |

## `dictionary`

`DICTIONARY` of `core.lookup`, version 28 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `name` | always | `{"type":"string","minLength":1}` |
| `wordCount` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
| `bytes` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
| `indexBytes` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
| `form` | always | `{"type":"string","minLength":1}` |
| `addedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `earlierGrowth`

`EARLIER_GROWTH` of `core.companion`, version 9 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `tenths` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `days` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `counted` | may be missing | `{"type":"array","items":{"type":"string","minLength":1}}` |

## `edition`

`EDITION` of `core.library`, version 16 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bookId` | always | `{"type":"string","minLength":1}` |
| `medium` | always | `{"type":"string","enum":["text","audio"]}` |
| `format` | always | `{"type":"string","minLength":1}` |
| `cover` | may be missing | `{"type":"object","properties":{"fingerprint":{"type":"string","minLength":1},"mediaType":{"type":"string","pattern":"^image\\/[\\w.+-]+$"}},"required":["fingerprint","mediaType"]}` |
| `outline` | may be missing | `{"type":"object","properties":{"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"chapters":{"minItems":1,"type":"array","items":{"type":"object","properties":{"characters":{"type":"integer","minimum":0,"maximum":9007199254740991},"words":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["characters","words"]}},"contents":{"type":"array","items":{"type":"object","properties":{"title":{"type":"string"},"depth":{"type":"integer","minimum":0,"maximum":9007199254740991},"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"printedPage":{"type":"string","minLength":1}},"required":["title","depth","chapter","charactersBefore"]}}},"required":["countingRule","chapters","contents"]}` |
| `recording` | may be missing | `{"type":"object","properties":{"seconds":{"type":"number","minimum":0},"chapters":{"type":"array","items":{"type":"object","properties":{"title":{"type":"string"},"startsAt":{"type":"number","minimum":0}},"required":["title","startsAt"]}},"parts":{"minItems":1,"type":"array","items":{"type":"object","properties":{"from":{"type":"integer","minimum":0,"maximum":9007199254740991},"to":{"type":"integer","minimum":1,"maximum":9007199254740991},"mediaType":{"type":"string","pattern":"^audio\\/[\\w.+-]+$"},"seconds":{"type":"number","minimum":0}},"required":["from","to","mediaType","seconds"]}}},"required":["seconds","chapters","parts"]}` |

## `fact`

`FACT` of `core.sessions`, version 5 · a fact: every one is kept, none is changed

| Field | Present | Form |
|---|---|---|
| `what` | always | `{"type":"string","minLength":1}` |
| `at` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `day` | always | `{"type":"string","format":"date","pattern":"^(?:(?:\\d\\d[2468][048]\|\\d\\d[13579][26]\|\\d\\d0[48]\|[02468][048]00\|[13579][26]00)-02-29\|\\d{4}-(?:(?:0[13578]\|1[02])-(?:0[1-9]\|[12]\\d\|3[01])\|(?:0[469]\|11)-(?:0[1-9]\|[12]\\d\|30)\|(?:02)-(?:0[1-9]\|1\\d\|2[0-8])))$"}` |
| `timeZone` | always | `{"type":"string","minLength":1}` |
| `utcOffsetMinutes` | always | `{"type":"integer","minimum":-1439,"maximum":1439}` |
| `details` | always | `{"type":"object","propertyNames":{"type":"string"},"additionalProperties":{"$ref":"#/$defs/__schema0"}}` |

`#/$defs/__schema0` is `{"anyOf":[{"type":"string"},{"type":"number"},{"type":"boolean"},{"type":"null"},{"type":"array","items":{"$ref":"#/$defs/__schema0"}},{"type":"object","propertyNames":{"type":"string"},"additionalProperties":{"$ref":"#/$defs/__schema0"}}]}`

## `file`

`FILE` of `core.library`, version 4 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bytes` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `firstRun`

`FIRST_RUN` of `shell.layers`, version 17 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isDone` | always | `{"type":"boolean"}` |
| `step` | may be missing | `{"type":"string"}` |

## `hint`

`HINT` of `shell.layers`, version 11 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isShown` | always | `{"type":"boolean"}` |

## `language`

`LANGUAGE` of `shell.words`, version 2 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `language` | always | `{"type":"string","enum":["en","bg"]}` |

## `look`

`LOOK` of `shell.look`, version 14 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `look` | always | `{"type":"string","minLength":1}` |

## `note`

`NOTE` of `core.notes`, version 26 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bookId` | always | `{"type":"string","minLength":1}` |
| `editionId` | always | `{"type":"string","minLength":1}` |
| `what` | always | `{"type":"string","enum":["bookmark","highlight"]}` |
| `from` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `to` | may be missing | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `quote` | always | `{"type":"string"}` |
| `colour` | may be missing | `{"type":"string","minLength":1}` |
| `text` | may be missing | `{"type":"string","minLength":1}` |
| `madeAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `changedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `openSession`

`OPEN_SESSION` of `core.sessions`, version 16 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `editionId` | always | `{"type":"string","minLength":1}` |
| `mode` | always | `{"type":"string","enum":["read","listen","readaloud","linked","gamebook"]}` |
| `startedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `endedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `day` | always | `{"type":"string","format":"date","pattern":"^(?:(?:\\d\\d[2468][048]\|\\d\\d[13579][26]\|\\d\\d0[48]\|[02468][048]00\|[13579][26]00)-02-29\|\\d{4}-(?:(?:0[13578]\|1[02])-(?:0[1-9]\|[12]\\d\|3[01])\|(?:0[469]\|11)-(?:0[1-9]\|[12]\\d\|30)\|(?:02)-(?:0[1-9]\|1\\d\|2[0-8])))$"}` |
| `timeZone` | always | `{"type":"string","minLength":1}` |
| `utcOffsetMinutes` | always | `{"type":"integer","minimum":-1439,"maximum":1439}` |
| `activeSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `idleSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `from` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `to` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `words` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `wordSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `audioSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `playbackSpeed` | always | `{"anyOf":[{"type":"number","exclusiveMinimum":0},{"type":"null"}]}` |
| `appVersion` | always | `{"type":"string","minLength":1}` |
| `continues` | may be missing | `{"type":"string","minLength":1}` |

## `openedFinds`

`OPENED_FINDS` of `core.companion`, version 24 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `count` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `outfit`

`OUTFIT` of `core.companion`, version 25 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `head` | may be missing | `{"type":"string","minLength":1}` |
| `eyes` | may be missing | `{"type":"string","minLength":1}` |
| `neck` | may be missing | `{"type":"string","minLength":1}` |
| `seen` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `ownFont`

`OWN_FONT` of `core.library`, version 20 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `name` | always | `{"type":"string","minLength":1}` |
| `files` | always | `{"minItems":1,"type":"array","items":{"type":"object","properties":{"fingerprint":{"type":"string","minLength":1},"bytes":{"type":"integer","minimum":1,"maximum":9007199254740991},"style":{"type":"string","enum":["normal","italic"]},"weight":{"type":"string","minLength":1}},"required":["fingerprint","bytes","style","weight"]}}` |
| `hasCyrillic` | always | `{"type":"boolean"}` |

## `ownPageColours`

`OWN_PAGE_COLOURS` of `core.library`, version 20 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `text` | always | `{"type":"string","pattern":"^#[\\da-f]{6}$"}` |
| `paper` | always | `{"type":"string","pattern":"^#[\\da-f]{6}$"}` |

## `ownShelf`

`OWN_SHELF` of `core.library`, version 34 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `name` | always | `{"type":"string","minLength":1}` |
| `madeAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `books` | always | `{"type":"array","items":{"type":"string","minLength":1}}` |

## `persistenceRequest`

`PERSISTENCE_REQUEST` of `shell.import`, version 8 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `askedIn` | always | `{"type":"string","enum":["tab","installedApp"]}` |

## `personalSwitch`

`PERSONAL_SWITCH` of `shell.registry`, version 1 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isOn` | always | `{"type":"boolean"}` |

## `place`

`PLACE` of `core.locator`, version 16 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `locator` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `movedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `playbackSpeed`

`PLAYBACK_SPEED` of `core.library`, version 16 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `speed` | always | `{"type":"number","exclusiveMinimum":0}` |

## `readingSettings`

`READING_SETTINGS` of `core.library`, version 12 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `font` | may be missing | `{"type":"string","minLength":1}` |
| `size` | may be missing | `{"type":"number","exclusiveMinimum":0}` |
| `lineSpacing` | may be missing | `{"type":"number","exclusiveMinimum":0}` |
| `usesPublisherStyle` | may be missing | `{"type":"boolean"}` |
| `fit` | may be missing | `{"type":"string","enum":["page","width"]}` |
| `margins` | may be missing | `{"type":"number","exclusiveMinimum":0}` |
| `pageColour` | may be missing | `{"type":"string","minLength":1}` |
| `columns` | may be missing | `{"type":"number","enum":[1,2]}` |
| `flow` | may be missing | `{"type":"string","enum":["pages","roll"]}` |
| `usesHyphens` | may be missing | `{"type":"boolean"}` |
| `warmLight` | may be missing | `{"type":"integer","minimum":0,"maximum":100}` |
| `turnsWithVolume` | may be missing | `{"type":"boolean"}` |

## `readingVoice`

`READING_VOICE` of `core.library`, version 27 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `voiceId` | may be missing | `{"type":"string","minLength":1}` |
| `speed` | always | `{"type":"number","exclusiveMinimum":0}` |

## `recordingSound`

`RECORDING_SOUND` of `core.library`, version 32 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `skipsSilence` | always | `{"type":"boolean"}` |
| `louderBy` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `reminder`

`REMINDER` of `core.companion`, version 35 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isOn` | always | `{"type":"boolean"}` |
| `minute` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `reward`

`REWARD` of `core.rewards`, version 22 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isSeen` | always | `{"type":"boolean"}` |

## `roomThing`

`ROOM_THING` of `core.companion`, version 23 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `place` | may be missing | `{"type":"string","minLength":1}` |

## `savedWord`

`SAVED_WORD` of `core.lookup`, version 28 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `word` | always | `{"type":"string","minLength":1}` |
| `headword` | may be missing | `{"type":"string","minLength":1}` |
| `meaning` | may be missing | `{"type":"string","minLength":1}` |
| `sentence` | always | `{"type":"string"}` |
| `bookId` | always | `{"type":"string","minLength":1}` |
| `editionId` | always | `{"type":"string","minLength":1}` |
| `place` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `savedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `session`

`SESSION` of `core.sessions`, version 16 · a fact: every one is kept, none is changed

| Field | Present | Form |
|---|---|---|
| `editionId` | always | `{"type":"string","minLength":1}` |
| `mode` | always | `{"type":"string","enum":["read","listen","readaloud","linked","gamebook"]}` |
| `startedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `endedAt` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `day` | always | `{"type":"string","format":"date","pattern":"^(?:(?:\\d\\d[2468][048]\|\\d\\d[13579][26]\|\\d\\d0[48]\|[02468][048]00\|[13579][26]00)-02-29\|\\d{4}-(?:(?:0[13578]\|1[02])-(?:0[1-9]\|[12]\\d\|3[01])\|(?:0[469]\|11)-(?:0[1-9]\|[12]\\d\|30)\|(?:02)-(?:0[1-9]\|1\\d\|2[0-8])))$"}` |
| `timeZone` | always | `{"type":"string","minLength":1}` |
| `utcOffsetMinutes` | always | `{"type":"integer","minimum":-1439,"maximum":1439}` |
| `activeSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `idleSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `from` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `to` | always | `{"type":"object","properties":{"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"around":{"type":"object","properties":{"before":{"type":"string"},"after":{"type":"string"}},"required":["before","after"]},"progress":{"type":"number","minimum":0,"maximum":1},"secondsBefore":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["chapter","charactersBefore","countingRule","around","progress"]}` |
| `words` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `wordSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `audioSeconds` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `playbackSpeed` | always | `{"anyOf":[{"type":"number","exclusiveMinimum":0},{"type":"null"}]}` |
| `appVersion` | always | `{"type":"string","minLength":1}` |
| `continues` | may be missing | `{"type":"string","minLength":1}` |

## `signedIn`

`SIGNED_IN` of `platform.profile`, version 30 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `session` | always | `{"type":"string","minLength":1}` |
| `since` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |
| `marks` | always | `{"type":"object","propertyNames":{"type":"string"},"additionalProperties":{"type":"string"}}` |
| `step` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `swappedPages`

`SWAPPED_PAGES` of `shell.panes`, version 15 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isSwapped` | always | `{"type":"boolean"}` |

## `unshownBook`

`UNSHOWN_BOOK` of `feature.reader`, version 10 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bookId` | always | `{"type":"string","minLength":1}` |

## `voyage`

`VOYAGE` of `core.companion`, version 31 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `level` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
| `cabins` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `yearGoal`

`YEAR_GOAL` of `core.library`, version 33 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `books` | always | `{"type":"integer","minimum":1,"maximum":9007199254740991}` |
