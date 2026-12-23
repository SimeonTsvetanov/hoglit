# DATA — what the app stores

Written by `pnpm generate`; never edited by hand. From the kinds that the built modules export, made with `defineRecord` and `defineFact`. What later waves will store: [`ARCHITECTURE.md`](ARCHITECTURE.md) §5.

Every record also has its `id` and the `version` of its kind. The form of a field is JSON Schema; `{}` means that only the code says more. A field that this version does not know is kept as it is.

## `personalSwitch`

`PERSONAL_SWITCH` of `shell.registry`, version 1 · a record: only the latest state is kept

| Field | Present | Form |
|---|---|---|
| `isOn` | always | `{"type":"boolean"}` |
