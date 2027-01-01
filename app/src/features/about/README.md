# feature.about

## What it is for
The screen About: what Hoglit is, which version runs and what is new in it, with the ways to us, to the privacy page and to the
licences. And the way of the app to the home screen: a row in Settings and in the menu, a sheet with the two steps where the
browser cannot do it, and one offer. The letter and the licences themselves belong to `feature.help`.

## Its door
`app/src/features/about/index.ts`.
- `featureAbout`: the manifest.
- `VERSIONS` and `SETTLED_VERSIONS`, by `app/package.json`: the news of each version, for the website too.

## Hears and sends
Hears `session.ended`: somebody who has read ten minutes in all may be offered to install the app. Sends nothing.

## Data it owns
None. It claims two names of `hint` (`shell.layers`): `feature.about.version-<number>` and `feature.about.install-offer`.

## Switches
Free. Switch: release. When it is off, the reader notices: No About in the menu, and nobody offers to install the app; reading
is unchanged.

## How to extend it
**A new version** is one entry at the top of [versions.ts](versions.ts), in every language, and its number in
[newest-version.ts](newest-version.ts): the app shows it, and a reader of an older version gets one note on the shelf. **Another note** is one word in `News` (`news.ts`) and its row in
`ui/shelf-news.tsx`. The slot `shelf.news` is drawn by the shelf, above its buttons.

**The seventh tap** on the sign of the app opens the tour of the finished ship (`main.tour`), for whoever shows or checks it.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
