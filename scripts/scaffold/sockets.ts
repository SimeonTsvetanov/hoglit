// The sockets that `pnpm new:piece` knows. The task that cuts a new socket (docs/PLAN.md §4) adds its line here.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { checkName } from "./names.ts";
import type { Socket } from "./socket.ts";
import { serverRoute } from "./sockets/server-route.ts";
import { storageBody } from "./sockets/storage-body.ts";
import { storageStep } from "./sockets/storage-step.ts";

/** Every socket, in the order in which the command lists them. */
export const SOCKETS: readonly Socket[] = [storageBody, storageStep, serverRoute];

/**
 * Returns the socket and the name of the piece that a command was asked for.
 *
 * @param words - What stands after the command: `storage-step add-word`.
 * @throws {@link ExpectedFailure} when there is no such socket, or not exactly one good name. It lists the sockets.
 */
export function readPiece(words: readonly string[]): {
  readonly socket: Socket;
  readonly name: string;
} {
  const [socketName = "", name = "", ...more] = words;
  const socket = SOCKETS.find((candidate) => candidate.name === socketName);
  if (socket === undefined) {
    const problem = socketName === "" ? "No socket was named" : `"${socketName}" is not a socket`;
    throw new ExpectedFailure(`${problem} that this command knows. ${listSockets()}`);
  }
  if (name === "" || more.length > 0) {
    throw new ExpectedFailure(
      `A ${socket.name} needs one name, like \`pnpm new:piece ${socket.name} ${socket.example}\`.`,
    );
  }
  return { socket, name: checkName(name) };
}

function listSockets(): string {
  const width = Math.max(...SOCKETS.map(({ name, example }) => `${name} ${example}`.length));
  const lines = SOCKETS.map(
    ({ name, example, what }) => `  pnpm new:piece ${`${name} ${example}`.padEnd(width)}  ${what}`,
  );
  return ["Write one of these, with a name of your own:", ...lines].join("\n");
}
