// Looks from outside whether two settings at Cloudflare are right: `nel` has to be off and `always_use_https` on. They belong
// to the zone, which is everything under hoglit.com. No publication sets them, and both were found the wrong way round on
// 2026-12-23, so the live check looks for what they do (docs/STACK.md, "What Cloudflare holds that the repository does not").
import type { LiveAnswer } from "./ask-live.ts";

/**
 * The headers that make a browser send reports about the reader's visit to somebody. The app promises to send nothing, and
 * no line of its code would show that this happens.
 */
const REPORTING_HEADERS = ["NEL", "Report-To", "Reporting-Endpoints"];

/**
 * Says which header makes the browser report somewhere, or `undefined` when none does.
 *
 * @remarks
 * Cloudflare calls the first two "Network Error Logging" and sends them with every answer of a zone where it is on
 * (https://developers.cloudflare.com/network-error-logging/).
 */
export function findReportingHeader(headers: Headers): string | undefined {
  const name = REPORTING_HEADERS.find((reporting) => headers.has(reporting));
  if (name === undefined) return undefined;
  return (
    `came with ${name}: ${headers.get(name) ?? ""}, which makes the reader's browser send reports to another address. Switch ` +
    "off Network Error Logging at Cloudflare (Network, or the setting `nel` of the zone). When it is off already, a rule of " +
    "the zone adds the header: take it out"
  );
}

/** Returns the address of the app with `http` in place of `https`. */
export function insecureAddressOf(appAddress: string): string {
  return appAddress.replace(/^https:/, "http:");
}

/**
 * Says what is wrong with the answer of {@link insecureAddressOf}, or `undefined` when it leads to the app. Our own header
 * `Strict-Transport-Security` does not do that at a first visit: a browser learns it only over https.
 */
export function findInsecureProblem(
  { status, headers }: LiveAnswer,
  appAddress: string,
): string | undefined {
  const target = headers.get("Location");
  if (status >= 300 && status < 400 && target === appAddress) return undefined;
  const led = target === null ? "" : ` and led to ${target}`;
  return (
    `answered HTTP ${String(status)}${led}, but has to lead to ${appAddress}. Switch on Always Use HTTPS at Cloudflare ` +
    "(SSL/TLS, Edge Certificates, or the setting `always_use_https` of the zone)"
  );
}
