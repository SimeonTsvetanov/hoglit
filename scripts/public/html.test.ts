import { describe, expect, it } from "vitest";
import { html, htmlJson, joinHtml } from "./html.ts";

describe("html", () => {
  it("escapes a text, between tags and inside an attribute", () => {
    const text = `<b> & "x" 'y'`;
    expect(html`<p title="${text}">${text}</p>`.markup).toBe(
      '<p title="&lt;b&gt; &amp; &quot;x&quot; &#39;y&#39;">&lt;b&gt; &amp; &quot;x&quot; &#39;y&#39;</p>',
    );
  });

  it("keeps HTML that is put into HTML", () => {
    const lines = joinHtml([html`<b>a</b>`, html`<b>b</b>`]);
    expect(lines.markup).toBe("<b>a</b>\n<b>b</b>");
    expect(html`<p>${lines}</p>`.markup).toBe("<p><b>a</b>\n<b>b</b></p>");
  });

  it("lets no text end a script early", () => {
    const { markup } = htmlJson({ text: "</script>" });
    expect(markup).not.toContain("<");
    expect(JSON.parse(markup)).toEqual({ text: "</script>" });
  });
});
