// How an office document looks. Its own letters, sizes and margins were made for a sheet of paper, so only what they mean is kept, and the
// looks come from here. As for any book, the reader can switch them off.

/** The style sheet of every office document. */
export const OFFICE_STYLES = `
h1, h2, h3, h4, h5, h6 { margin: 1.5em 0 0.8em; }
h1, h2, .subtitle, .center { text-align: center; text-indent: 0; }
.subtitle { font-style: italic; margin: 0 0 1.5em; }
.right { text-align: right; text-indent: 0; }
.cite { margin: 1em 1.5em; }
.empty-line { height: 1em; }
.text-box { margin: 1em 1.5em; }
table { border-collapse: collapse; margin: 1em 0; }
td { padding: 0.2em 0.6em 0.2em 0; vertical-align: top; text-indent: 0; }
td p { text-indent: 0; text-align: left; margin: 0; }
li { text-align: left; }
.note { font-size: 0.75em; vertical-align: super; line-height: 0; }
.notes { font-size: 0.9em; margin-top: 2em; }
.note-title { font-weight: bold; margin: 0; text-indent: 0; }
`;
