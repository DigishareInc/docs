import { expect, test } from "bun:test";
import { pageId, toPage, toSections } from "./mcp-index";

const SITE = "https://x.test/docs";

test("a content file gets the address the site gives it", () => {
  expect(pageId("fr/4.guides/2.message-templates/1.whatsapp.md")).toBe("fr/guides/message-templates/whatsapp");
  expect(pageId("fr/2.developer-guides/3.campaigns/Sms/index.md")).toBe("fr/developer-guides/campaigns/sms");
});

test("components become plain markdown, code stays as written, links get the language and the site", () => {
  const [intro, api] = toSections(
    [
      "::note", "See [auth](/developer-guides/authentication) and [fr](/fr/guides).", "![p](/docs/p.webp)", "::",
      '::card{icon="i" title="Start" to="/guides"}', "Text", "::",
      "## 1. API",
      "::api-playground", "---", "method: POST", "url: https://api.test/v1", "headers:", "  Authorization: Bearer T", "body:", "  a: 1", "---", "::",
      "```md", "## not a heading", "::note", "```",
    ].join("\n"),
    "en", SITE,
  );
  expect(intro.text).toBe(`See [auth](${SITE}/en/developer-guides/authentication) and [fr](${SITE}/fr/guides).\n![p](${SITE}/docs/p.webp)\n**[Start](${SITE}/en/guides)**\nText`);
  expect(api.title).toBe("1. API");
  expect(api.text).toContain("POST https://api.test/v1\nAuthorization: Bearer T");
  expect(api.text).toContain("```md\n## not a heading\n::note\n```");
});

test("metadata comes from the front matter; a wrong field or a lost anchor fails", () => {
  const md = (front: string) => `---\ntitle: T\n${front}\n---\n:guide-video{src="/docs/v.mp4" poster="/p.webp"}\n\n## Étape *1*\ntext\n`;
  const h2 = new Map([["Étape 1", "étape-1"]]);
  const page = toPage("fr/4.guides/4.a.md", md("app_path: /tickets\nkeywords: [nexporter]"), SITE, h2, "2026-12-16");
  expect(page).toMatchObject({ id: "fr/guides/a", audience: "client", app_path: ["/tickets"], keywords: ["nexporter"], video: `${SITE}/docs/v.mp4` });
  expect(page.sections).toEqual([{ id: "fr/guides/a#étape-1", title: "Étape 1", url: `${SITE}/fr/guides/a#%C3%A9tape-1`, text: "text" }]);
  expect(() => toPage("fr/4.guides/4.a.md", md("audience: boss"), SITE, h2, null)).toThrow("audience");
  expect(() => toPage("fr/4.guides/4.a.md", md("app_path: tickets"), SITE, h2, null)).toThrow("app_path");
  expect(() => toPage("fr/4.guides/4.a.md", md(""), SITE, new Map(), null)).toThrow("anchor");
});
