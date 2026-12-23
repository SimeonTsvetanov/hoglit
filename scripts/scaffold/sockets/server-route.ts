// The socket for routes of the server: one address and what it answers.
import { addItem, addToList } from "../add-line.ts";
import { toCamelCase } from "../names.ts";
import type { Socket } from "../socket.ts";
import { fillTemplate } from "../template.ts";

const ROUTES = "edge/src/routes/list.ts";
const SAMPLES = "edge/test/support/route-bench.ts";

/**
 * Drafts a route. It reads the records that `edge.profile` keeps, because that table is there and has an owner in it.
 */
export const serverRoute: Socket = {
  name: "server-route",
  what: "one address of the server and what it answers",
  example: "bookmarks",
  draft: (name, files) => {
    const camelName = toCamelCase(name);
    const values = { name, camelName };
    const item = `${camelName}Route`;
    const sample = {
      list: "ROUTE_SAMPLES",
      key: `"/v1/${name}/:id"`,
      item: fillTemplate("server-route/sample.ts", values).trim(),
    };
    return {
      name: `server-route ${name}`,
      newFiles: {
        [`edge/src/routes/${name}.ts`]: fillTemplate("server-route/route.ts", values),
        [`edge/test/${name}-route.test.ts`]: fillTemplate("server-route/route.test.ts", values),
      },
      changedFiles: {
        ...addToList(files, {
          path: ROUTES,
          list: "ROUTES",
          item,
          isBefore: (existing) => existing < item,
          names: `{ ${item} }`,
          address: `./${name}.ts`,
        }),
        [SAMPLES]: addItem({ path: SAMPLES, text: files.read(SAMPLES) }, sample),
      },
      note: "Settle its address and who owns the data before the server is deployed.",
    };
  },
};
