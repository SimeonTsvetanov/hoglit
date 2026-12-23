// The socket for storage bodies: a new way to keep records and facts, such as a database of a phone.
import { addDoor, addToCard } from "../add-line.ts";
import { toPascalCase } from "../names.ts";
import type { Socket } from "../socket.ts";
import { fillTemplate } from "../template.ts";

const PACKAGE = "packages/platform/package.json";
const FOLDER = "packages/platform/src/storage";
const CARD = `${FOLDER}/README.md`;

/**
 * Drafts a storage body. It keeps everything in memory, so it passes the kit and is of no use until its device is
 * written.
 */
export const storageBody: Socket = {
  name: "storage-body",
  what: "a way to keep records and facts on a device",
  example: "sqlite",
  draft: (name, files) => {
    const values = { name, pascalName: toPascalCase(name) };
    const door = { name: `./storage/${name}`, file: `./src/storage/${name}.ts` };
    return {
      name: `storage-body ${name}`,
      newFiles: {
        [`${FOLDER}/${name}.ts`]: fillTemplate("storage-body/body.ts", values),
        [`${FOLDER}/${name}-device.ts`]: fillTemplate("storage-body/device.ts", values),
        [`${FOLDER}/${name}.test.ts`]: fillTemplate("storage-body/body.test.ts", values),
      },
      changedFiles: {
        [PACKAGE]: addDoor({ path: PACKAGE, text: files.read(PACKAGE) }, door),
        // because the documentation check asks that a card names everything its module gives away
        [CARD]: addToCard(
          { path: CARD, text: files.read(CARD) },
          "Its door",
          `TODO(storage-body ${name}): what \`create${values.pascalName}Storage\` from \`${door.name}\` is for.`,
        ),
      },
      note: "No app uses the body yet: when it is written, choose it in app/src/main.web.ts or main.android.ts.",
    };
  },
};
