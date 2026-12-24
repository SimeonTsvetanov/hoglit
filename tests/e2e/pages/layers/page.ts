// The whole shell with two made-up features in the place of the real ones. `?failures=CODE,CODE` tells it what could not
// be read at the start.
import "../../../../app/src/app.css";
import { ERROR_CODES, type ErrorCode } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { createWebFiles } from "@app/platform/files/web";
import { storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { windowPort } from "@app/platform/window";
import { createWebWindow } from "@app/platform/window/web";
import { MODULES } from "../../../../app/src/modules.ts";
import {
  madeUpExtra,
  madeUpFeature,
} from "../../../../app/src/shell/layers/test/made-up-features.tsx";
import { startRegistry } from "../../../../app/src/shell/registry/index.ts";
import { showApp } from "../../../../app/src/show-app.tsx";

const isCode = (text: string): text is ErrorCode => Object.hasOwn(ERROR_CODES, text);
const codes = new URLSearchParams(location.search).get("failures")?.split(",") ?? [];

const registry = startRegistry({
  // The one with a switch comes first: so its screen "main.twin" wins over the other's while it is on.
  modules: [...MODULES.filter(({ id }) => !id.startsWith("feature.")), madeUpExtra, madeUpFeature],
  bodies: [
    filesPort.bind(createWebFiles()),
    storagePort.bind(createMemoryStorage()),
    windowPort.bind(createWebWindow()),
  ],
  dormant: new Set(),
  hasPro: true,
  personalOff: new Set(),
  savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
});
await showApp({ registry, failures: codes.filter(isCode).map((code) => ({ code })) });
