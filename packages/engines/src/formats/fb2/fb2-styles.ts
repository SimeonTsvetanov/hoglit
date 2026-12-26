// How the parts of an FB2 look. The format says only what a text is, so every reader of it brings styles of its own; these are ours. As
// for any book, the reader can switch them off, and colours and letters come from their own settings.

/** The one style sheet of every chapter. */
export const FB2_STYLES = `
.title { text-align: center; margin: 1.5em 0 1em; }
.subtitle { text-align: center; font-weight: bold; margin: 1em 0; text-indent: 0; }
.picture { text-align: center; margin: 1em 0; }
.empty-line { height: 1em; }
.epigraph { margin: 1em 0 1em 25%; font-style: italic; }
.cite { margin: 1em 1.5em; }
.text-author, .date { text-align: right; text-indent: 0; }
.poem { margin: 1em 0 1em 1.5em; }
.stanza { margin: 0.8em 0; }
.v { text-indent: -1.5em; padding-left: 1.5em; margin: 0; text-align: left; }
.annotation { margin: 1.5em 0; }
.note { font-size: 0.75em; vertical-align: super; line-height: 0; }
sup .note { font-size: 1em; vertical-align: baseline; }
.note-text { margin: 0.8em 0; }
.note-title { font-weight: bold; margin: 0; text-indent: 0; }
`;
