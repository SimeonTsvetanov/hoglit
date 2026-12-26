// How a text without styles of its own looks. As for any book, the reader can switch them off, and colours and letters come from their own
// settings.

/** The style sheet of every kind but HTML, which brings its own. */
export const PLAIN_STYLES = `
h1, h2, h3 { text-align: center; margin: 1.5em 0 1em; }
.subtitle, .break { text-align: center; text-indent: 0; margin: 1em 0; }
.subtitle { font-weight: bold; }
.empty-line { height: 1em; }
.verses { text-indent: 0; text-align: left; margin: 1em 0 1em 1.5em; }
.poem { margin: 1em 0 1em 1.5em; }
/* What is left of a verse that is too long for its line stands further in. */
.poem p { text-indent: -1.5em; padding-left: 1.5em; margin: 0; text-align: left; }
.epigraph { margin: 1em 0 1em 25%; font-style: italic; }
.dedication { margin: 1em 0 1em 25%; }
.cite { margin: 1em 1.5em; }
.signed, .date { text-align: right; text-indent: 0; }
.poem p.signed { text-align: right; text-indent: 0; }
.stage { text-indent: 0; font-style: italic; margin: 1em 0; }
.about-edition { font-size: 0.85em; margin-top: 3em; }
.about-edition p { text-indent: 0; margin: 0; text-align: left; }
.note { font-size: 0.75em; vertical-align: super; line-height: 0; }
.notes { font-size: 0.9em; margin-top: 2em; }
.note-title { font-weight: bold; margin: 0; text-indent: 0; }
pre { white-space: pre-wrap; }
`;
