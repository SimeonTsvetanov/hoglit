# DATA — what the app stores

Written by `pnpm generate`; never edited by hand. From the kinds that the built modules export, made with `defineRecord` and `defineFact`. What later waves will store: [`ARCHITECTURE.md`](ARCHITECTURE.md) §5.

Every record also has its `id` and the `version` of its kind. The form of a field is JSON Schema; `{}` means that only the code says more. A field that this version does not know is kept as it is.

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

## `edition`

`EDITION` of `core.library`, version 4 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bookId` | always | `{"type":"string","minLength":1}` |
| `medium` | always | `{"type":"string","enum":["text","audio"]}` |
| `format` | always | `{"type":"string","minLength":1}` |
| `cover` | may be missing | `{"type":"object","properties":{"fingerprint":{"type":"string","minLength":1},"mediaType":{"type":"string","pattern":"^image\\/[\\w.+-]+$"}},"required":["fingerprint","mediaType"]}` |
| `outline` | may be missing | `{"type":"object","properties":{"countingRule":{"type":"integer","minimum":1,"maximum":9007199254740991},"chapters":{"minItems":1,"type":"array","items":{"type":"object","properties":{"characters":{"type":"integer","minimum":0,"maximum":9007199254740991},"words":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["characters","words"]}},"contents":{"type":"array","items":{"type":"object","properties":{"title":{"type":"string"},"depth":{"type":"integer","minimum":0,"maximum":9007199254740991},"chapter":{"type":"integer","minimum":0,"maximum":9007199254740991},"charactersBefore":{"type":"integer","minimum":0,"maximum":9007199254740991},"printedPage":{"type":"string","minLength":1}},"required":["title","depth","chapter","charactersBefore"]}}},"required":["countingRule","chapters","contents"]}` |

## `file`

`FILE` of `core.library`, version 4 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `bytes` | always | `{"type":"integer","minimum":0,"maximum":9007199254740991}` |

## `firstRun`

`FIRST_RUN` of `feature.onboarding`, version 3 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isDone` | always | `{"type":"boolean"}` |

## `language`

`LANGUAGE` of `shell.words`, version 2 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `language` | always | `{"type":"string","enum":["en","bg"]}` |

## `personalSwitch`

`PERSONAL_SWITCH` of `shell.registry`, version 1 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isOn` | always | `{"type":"boolean"}` |
