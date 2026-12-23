// Breaks a sentence into lines: Prettier leaves comments and documents as they are.

const WIDTH = 120;

/**
 * Breaks a text between words, so that no line is longer than 120 characters unless one word is.
 *
 * @param prefix - What every line begins with, such as `// `.
 */
export function wrap(text: string, prefix = ""): string {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (line !== "" && prefix.length + longer.length > WIDTH) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  return [...lines, line].map((each) => `${prefix}${each}`).join("\n");
}
