import { describe, expect, it } from "vitest";
import { findInsecureProblem, findReportingHeader, insecureAddressOf } from "./zone-settings.ts";

describe("findReportingHeader", () => {
  it.each([
    ["NEL", '{"report_to":"cf-nel","max_age":604800}'],
    ["Report-To", '{"group":"cf-nel","endpoints":[{"url":"https://a.nel.cloudflare.com/report"}]}'],
    ["Reporting-Endpoints", 'default="https://reports.example.com/"'],
  ])("finds %s and says which setting to change", (name, value) => {
    const problem = findReportingHeader(new Headers({ [name.toLowerCase()]: value }));
    expect(problem).toContain(`came with ${name}: ${value}, which makes`);
    expect(problem).toContain("the setting `nel` of the zone");
  });

  it("is content with headers that send nothing", () => {
    const headers = new Headers({ "Referrer-Policy": "no-referrer", "Alt-Svc": 'h3=":443"' });
    expect(findReportingHeader(headers)).toBeUndefined();
  });
});

describe("findInsecureProblem", () => {
  const APP = "https://app.example.com/";
  const problemWith = (status: number, target?: string): string | undefined => {
    const headers = new Headers(target === undefined ? {} : { Location: target });
    return findInsecureProblem({ status, headers, content: new Uint8Array() }, APP);
  };

  it("asks the same address without https", () => {
    expect(insecureAddressOf(APP)).toBe("http://app.example.com/");
  });

  it.each([301, 308])("is content when HTTP %d leads to the app", (status) => {
    expect(problemWith(status, APP)).toBeUndefined();
  });

  it.each([
    { status: 200, target: undefined, says: "answered HTTP 200, but" },
    { status: 200, target: APP, says: `answered HTTP 200 and led to ${APP}, but` },
    {
      status: 301,
      target: "https://other.example.com/",
      says: "answered HTTP 301 and led to https://other.example.com/, but",
    },
    // Whoever types the address wants the app, not a page below it.
    {
      status: 301,
      target: `${APP}elsewhere`,
      says: `answered HTTP 301 and led to ${APP}elsewhere, but`,
    },
    { status: 404, target: APP, says: `answered HTTP 404 and led to ${APP}, but` },
  ])("refuses HTTP $status to $target and names the setting", ({ status, target, says }) => {
    const problem = problemWith(status, target);
    expect(problem).toContain(`${says} has to lead to ${APP}. Switch on Always Use HTTPS`);
    expect(problem).toContain("`always_use_https`");
  });
});
