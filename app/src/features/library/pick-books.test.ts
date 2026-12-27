// Where a book goes that the reader adds: into the folder of the phone, inside the app, or first to the question which of both.
import type { ModuleContext } from "@app/core/contracts";
import {
  type BookFolder,
  filesPort,
  type FilesPort,
  type GivenFile,
  platformFiles,
} from "@app/platform/files";
import { platformStorage, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { beforeEach, expect, it, vi } from "vitest";
import { openScreen } from "../../shell/layers/index.ts";
import { startRegistry } from "../../shell/registry/index.ts";
import { chooseFolder, settlePlace } from "./book-place.ts";
import { featureLibrary } from "./module.ts";
import { pickBooks } from "./pick-books.ts";

vi.mock(import("../../shell/layers/index.ts"), async (load) => ({
  ...(await load()),
  openScreen: vi.fn(),
}));

const book = (name: string): GivenFile => ({
  name,
  size: 0,
  read: () => Promise.resolve({ ok: true, value: new Uint8Array() }),
});

/** A phone with these files in its file window, and with a folder that has this name and these books in it. */
function createPhone(folderName?: string, inFolder: readonly GivenFile[] = []) {
  const found = (files: readonly GivenFile[]) => ({
    files,
    refused: [],
    settle: vi.fn(),
    done: vi.fn(),
  });
  const state = { name: folderName };
  const folder = {
    name: () => Promise.resolve(state.name),
    choose: vi.fn(() => {
      state.name = "Hoglit";
      return Promise.resolve(true);
    }),
    leave: () => Promise.resolve(),
    findNew: () => Promise.resolve(found(inFolder)),
    add: vi.fn(() => Promise.resolve(found([book("copied.epub")]))),
  } satisfies BookFolder;
  const files = {
    pick: vi.fn(() => Promise.resolve([book("inside.epub")])),
    handOver: vi.fn(),
    receiveWith: () => () => undefined,
    save: () => Promise.resolve({ ok: true, value: true }),
    folder,
  } satisfies FilesPort;
  return { files, folder, context: contextOver(files) };
}

/** The context of this module. Its other needs are left out, because nothing is drawn here. */
const contextOver = (files: FilesPort): ModuleContext =>
  startRegistry({
    modules: [
      platformStorage,
      platformFiles,
      { ...featureLibrary, needs: ["platform.storage", "platform.files"], hears: {} },
    ],
    bodies: [storagePort.bind(createMemoryStorage()), filesPort.bind(files)],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf("feature.library");

const namesHandedOver = ({ handOver }: { handOver: ReturnType<typeof vi.fn> }) =>
  handOver.mock.calls.flatMap(([given]) =>
    // because the port has just handed these over
    (given as { files: readonly GivenFile[] }).files.map(({ name }) => name),
  );

beforeEach(() => {
  vi.mocked(openScreen).mockClear();
});

it("copies into the folder when there is one, and tells the phone what to say meanwhile", async () => {
  const { files, folder, context } = createPhone("Books");
  await pickBooks(context, "Copying…");
  expect(folder.add).toHaveBeenCalledWith("Copying…");
  expect(namesHandedOver(files)).toEqual(["copied.epub"]);
  expect(files.pick).not.toHaveBeenCalled();
});

it("asks where books are kept while there is no folder and no answer, and adds nothing yet", async () => {
  const { files, context } = createPhone();
  await pickBooks(context, "");
  expect(openScreen).toHaveBeenCalledWith("alert.book-place");
  expect(files.handOver).not.toHaveBeenCalled();
});

it("keeps books inside the app after the reader has said so, and does not ask again", async () => {
  const { files, context } = createPhone();
  await settlePlace(context);
  await pickBooks(context, "");
  expect(openScreen).not.toHaveBeenCalled();
  expect(namesHandedOver(files)).toEqual(["inside.epub"]);
});

it("keeps books inside the app where there are no folders, straight from the tap", async () => {
  const { files } = createPhone();
  const picking = pickBooks(contextOver({ ...files, folder: undefined }), "");
  expect(files.pick).toHaveBeenCalledOnce(); // before anything was awaited
  await picking;
  expect(namesHandedOver(files)).toEqual(["inside.epub"]);
});

it("brings the books of a newly chosen folder, and lets the reader pick into an empty one", async () => {
  const full = createPhone(undefined, [book("there.epub")]);
  await chooseFolder(full.context, "");
  expect(namesHandedOver(full.files)).toEqual(["there.epub"]);
  expect(full.folder.add).not.toHaveBeenCalled();

  const empty = createPhone();
  await chooseFolder(empty.context, "Copying…");
  expect(namesHandedOver(empty.files)).toEqual(["copied.epub"]);
  // The question is answered: the next book goes into the folder without it.
  await pickBooks(empty.context, "");
  expect(openScreen).not.toHaveBeenCalled();
});
