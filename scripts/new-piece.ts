// `pnpm new:piece <socket> <name>`: writes the first draft of a piece that passes the kit of its socket.
import { openRepository, writeDraft } from "./scaffold/repository.ts";
import { readPiece } from "./scaffold/sockets.ts";
import { endWith } from "./shared/expected-failure.ts";

try {
  const root = process.cwd();
  const { socket, name } = readPiece(process.argv.slice(2));
  process.stdout.write(await writeDraft(root, socket.draft(name, openRepository(root))));
} catch (error) {
  endWith(error);
}
