// What a publication asks of Cloudflare, one function per request. Each names the page or the path of the API description
// (https://developers.cloudflare.com/api/, read on 2026-12-23 in the repository cloudflare/api-schemas) that it follows.
// A refused request answers with a 4xx status, `success: false` and a list of errors with a code and a message.
import { z } from "zod";
import { writeHeadersText } from "@app/app/server-headers";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { type AskCloudflare, Refusal } from "./ask-cloudflare.ts";
import type { BuiltFile } from "./built-files.ts";
import { COMPATIBILITY_DATE, type Target, WORKER_NAME } from "./target.ts";
import { refuseCutHashes, type UploadManifest } from "./upload-manifest.ts";

const UPLOAD_SESSION = z.object({ jwt: z.string(), buckets: z.array(z.array(z.string())) });

/** What Cloudflare wants to have before a publication. */
export type UploadSession = z.infer<typeof UPLOAD_SESSION>;

/**
 * Tells Cloudflare which files there are, and learns which of them it lacks: `POST …/assets-upload-session`
 * (https://developers.cloudflare.com/workers/static-assets/direct-upload/, "Upload manifest").
 *
 * @returns The hashes of the missing files, in groups to be uploaded together. Without a group everything is there, and
 * `jwt` is the completion token already; otherwise it is the token for the uploads.
 * @throws {@link ExpectedFailure} for a list with a cut hash. Then nothing is sent.
 */
export async function openUploadSession(
  ask: AskCloudflare,
  manifest: UploadManifest,
  worker: string,
): Promise<UploadSession> {
  refuseCutHashes(manifest);
  return ask(
    {
      purpose: "open an upload",
      method: "POST",
      path: `/scripts/${worker}/assets-upload-session`,
      body: { manifest },
    },
    UPLOAD_SESSION,
  );
}

/**
 * Uploads one group of files: `POST …/workers/assets/upload?base64=true` (the same page, "Upload Static Assets"). Each
 * file is a part of a form, named by its hash, as Base64 and with the type it will be served as.
 *
 * @returns The completion token with the last group, and `undefined` before.
 */
export async function uploadGroup(
  ask: AskCloudflare,
  uploadToken: string,
  files: readonly BuiltFile[],
): Promise<string | undefined> {
  const body = new FormData();
  for (const { hash, content, contentType } of files) {
    const base64 = Buffer.from(content).toString("base64");
    body.append(hash, new File([base64], hash, { type: contentType }));
  }
  const { jwt } = await ask(
    {
      purpose: "take a group of files",
      method: "POST",
      path: "/assets/upload?base64=true",
      body,
      uploadToken,
    },
    z.object({ jwt: z.string().optional() }),
  );
  return jwt;
}

/**
 * Makes a version of the uploaded files and shows it to every reader: `PUT …/scripts/{script_name}` (the same page,
 * "Upload static assets without a Worker script"). Without a main module Cloudflare serves the files and runs no code.
 *
 * @param completionToken - Good for one version only. Another try needs another upload session.
 */
export async function publishVersion(
  ask: AskCloudflare,
  completionToken: string,
  { worker, rules }: Pick<Target, "worker" | "rules">,
): Promise<void> {
  const metadata = {
    compatibility_date: COMPATIBILITY_DATE,
    assets: {
      jwt: completionToken,
      config: {
        html_handling: "auto-trailing-slash",
        // An address we do not have answers 404, with our page for it (app/build/not-found-page.ts):
        // https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/, "Custom 404 pages".
        not_found_handling: "404-page",
        _headers: writeHeadersText(rules),
      },
    },
  };
  const body = new FormData();
  body.append("metadata", JSON.stringify(metadata));
  await ask(
    { purpose: "publish the version", method: "PUT", path: `/scripts/${worker}`, body },
    z.unknown(),
  );
}

const VERSION_SHARE = z.object({ version_id: z.string(), percentage: z.number() });

/** A version of the app that readers get, and how many of a hundred get it. */
export type VersionShare = z.infer<typeof VERSION_SHARE>;

/**
 * Returns what readers get now: `GET …/scripts/{script_name}/deployments`. "The first deployment in the list is the latest
 * deployment actively serving traffic."
 *
 * @returns `undefined` when nothing was ever published.
 */
export async function readLiveVersions(
  ask: AskCloudflare,
  worker = WORKER_NAME,
): Promise<readonly VersionShare[] | undefined> {
  try {
    const { deployments } = await ask(
      {
        purpose: "say which version is live",
        method: "GET",
        path: `/scripts/${worker}/deployments`,
      },
      z.object({ deployments: z.array(z.object({ versions: z.array(VERSION_SHARE) })) }),
    );
    return deployments[0]?.versions;
  } catch (error) {
    if (error instanceof Refusal && error.status === 404) return undefined;
    throw error;
  }
}

/**
 * Shows readers versions that Cloudflare has already: `POST …/scripts/{script_name}/deployments`. It keeps the last 100
 * (https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/).
 */
export async function showVersions(
  ask: AskCloudflare,
  versions: readonly VersionShare[],
  worker = WORKER_NAME,
): Promise<void> {
  const body = { strategy: "percentage", versions };
  await ask(
    { purpose: "put a version back", method: "POST", path: `/scripts/${worker}/deployments`, body },
    z.unknown(),
  );
}

/**
 * Makes sure that the address leads to the app, or to the other Worker that is named: `GET` and, only when it leads nowhere yet, `PUT …/workers/domains`.
 *
 * @throws {@link ExpectedFailure} when the address leads to another Worker. It is not taken away from it.
 */
export async function attachDomain(
  ask: AskCloudflare,
  hostname: string,
  worker = WORKER_NAME,
): Promise<void> {
  const domains = await ask(
    {
      purpose: `say where ${hostname} leads`,
      method: "GET",
      path: `/domains?hostname=${encodeURIComponent(hostname)}`,
    },
    z.array(z.object({ hostname: z.string(), service: z.string() })),
  );
  const owner = domains.find((domain) => domain.hostname === hostname)?.service;
  if (owner === worker) return;
  if (owner !== undefined) {
    throw new ExpectedFailure(
      `${hostname} leads to the Worker ${owner}, not to ${worker}. Detach it there in Cloudflare's dashboard, or ` +
        "correct the address in app.config.ts.",
    );
  }
  const body = { hostname, service: worker };
  await ask({ purpose: `attach ${hostname}`, method: "PUT", path: "/domains", body }, z.unknown());
}

/** Closes the second address that a Worker can have, at `workers.dev`: what stands at two addresses is found at the wrong one. */
export async function closeWorkersDev(ask: AskCloudflare, worker: string): Promise<void> {
  await ask(
    {
      purpose: `close the address of ${worker} at workers.dev`,
      method: "POST",
      path: `/scripts/${worker}/subdomain`,
      body: { enabled: false, previews_enabled: false },
    },
    z.unknown(),
  );
}
