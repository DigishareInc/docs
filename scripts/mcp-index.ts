/**
 * Writes .output/public/mcp-index.json: every page of the docs, cut at its H2 headings, as plain markdown with its metadata. The
 * calclytics service reads it (its MCP server and the in-app assistant), so a page is written once, here in content/.
 * Runs after `nuxt generate` (see package.json). A page the build did not produce is left out; a missing anchor fails the build.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Glob, YAML } from "bun";

export const AUDIENCES = ["client", "admin", "dev"] as const;
type Audience = (typeof AUDIENCES)[number];
export interface Section {
  id: string;
  title: string;
  url: string;
  text: string;
}
export interface Page {
  id: string;
  locale: string;
  path: string;
  title: string;
  description: string;
  url: string;
  audience: Audience;
  app_path: string[];
  keywords: string[];
  video: string | null;
  updated: string | null;
  sections: Section[];
}

/** "fr/4.guides/2.message-templates/1.whatsapp.md" → "fr/guides/message-templates/whatsapp" */
export const pageId = (file: string) =>
  file
    .replace(/\.md$/, "")
    .split("/")
    .map((part) => part.replace(/^\d+\./, "").toLowerCase())
    .filter((part, i, all) => part !== "index" || i < all.length - 1)
    .join("/");

const prop = (props: string, name: string) => props.match(new RegExp(`(?:^|[\\s{])${name}="([^"]*)"`))?.[1];

/** ::api-playground's YAML → the request and its example answer, as code. */
function playground(yaml: string): string {
  const p = YAML.parse(yaml) as Record<string, any>;
  const headers = Object.entries(p.headers ?? {}).map(([k, v]) => `${k}: ${v}`);
  const json = (label: string, v: unknown) => (v === undefined ? [] : [label, "```json", typeof v === "string" ? v.trim() : JSON.stringify(v, null, 2), "```"]);
  return [
    ...(p.description ? [String(p.description)] : []),
    "```http",
    `${p.method ?? "GET"} ${p.url}`,
    ...headers,
    "```",
    ...json("Body:", p.body),
    ...json("Response:", p.responseSample),
  ].join("\n");
}

/** MDC (Docus markdown) → plain markdown, cut at the H2 headings; the first part is the introduction. Code blocks are kept as they are. */
export function toSections(body: string, locale: string, site: string): { title: string | null; text: string }[] {
  const out: { title: string | null; lines: string[] }[] = [{ title: null, lines: [] }];
  const add = (line: string) => out[out.length - 1].lines.push(line);
  // a page link without its language is a 404 on the site: give it the page's own. A file (image, video) has none
  const absolute = (to: string) => (/^\/(?!\/)/.test(to) ? `${site}${/^\/(fr|en)(\/|#|$)|\.\w+$/.test(to) ? "" : `/${locale}`}${to}` : to);
  const lines = body.split("\n");
  let fence = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tick = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence || tick) {
      if (!fence) fence = tick!;
      else if (tick && tick[0] === fence[0] && tick.length >= fence.length && line.trim() === tick) fence = "";
      add(line);
      continue;
    }
    if (/^## /.test(line)) {
      out.push({ title: line.slice(3).trim(), lines: [] });
      continue;
    }
    const component = line.match(/^\s*:{1,}([A-Za-z][\w-]*)(\{.*\})?\s*$/);
    if (component) {
      const [, name, props = ""] = component;
      let yaml = "";
      if (lines[i + 1]?.trim() === "---") {
        const end = lines.findIndex((l, j) => j > i + 1 && l.trim() === "---");
        if (end > 0) {
          yaml = lines.slice(i + 2, end).join("\n");
          i = end;
        }
      }
      if (name === "api-playground") add(playground(yaml));
      const title = prop(props, "title") ?? prop(props, "label") ?? (name === "collapsible" ? prop(props, "name") : undefined);
      const to = prop(props, "to");
      if (title) add(to ? `**[${title}](${absolute(to)})**` : `**${title}**`);
      continue;
    }
    if (/^\s*:{2,}\s*$/.test(line)) continue;
    add(line.replace(/\]\((\/[^)\s]*)/g, (_, to) => `](${absolute(to)}`));
  }
  return out
    .map(({ title, lines }) => ({ title, text: lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/(\n+---)+\s*$/, "").trim() }))
    .filter((s) => s.text);
}

const plainTitle = (title: string) => title.replace(/[*`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
const list = (value: unknown): string[] => (value === undefined || value === null ? [] : [value].flat().map(String));

/** One content file → its index entry. `h2` are the ids of the built page's H2 headings, by their text. */
export function toPage(file: string, markdown: string, site: string, h2: Map<string, string>, updated: string | null): Page {
  const id = pageId(file);
  const [locale, ...rest] = id.split("/");
  const front = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const meta = (front ? YAML.parse(front[1]) : {}) as Record<string, any>;
  const body = markdown.slice(front?.[0].length ?? 0);
  const title = String(meta.title ?? body.match(/^# (.+)$/m)?.[1] ?? rest[rest.length - 1]);
  const url = `${site}/${id}`;
  const audience = meta.audience ?? (rest[0] === "guides" ? "client" : "dev");
  const app_path = list(meta.app_path);
  if (!AUDIENCES.includes(audience)) throw new Error(`${file}: audience must be one of ${AUDIENCES.join(", ")}, not "${audience}"`);
  if (app_path.some((p) => !p.startsWith("/"))) throw new Error(`${file}: app_path is a page of the app, like /tickets`);
  const video = body.match(/^:guide-video\{.*?src="([^"]+)"/m)?.[1];
  return {
    id, locale, path: rest.join("/"), title, description: String(meta.description ?? ""), url, audience, app_path,
    keywords: list(meta.keywords), video: video ? `${site}${video}` : null, updated,
    sections: toSections(body, locale, site).map((s) => {
      if (s.title === null) return { id, title, url, text: s.text };
      const heading = plainTitle(s.title);
      const anchor = h2.get(heading);
      if (!anchor) throw new Error(`${file}: the section "${heading}" has no anchor on the built page`);
      return { id: `${id}#${anchor}`, title: heading, url: `${url}#${encodeURIComponent(anchor)}`, text: s.text };
    }),
  };
}

const unescape = (html: string) =>
  html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const headings = (html: string) =>
  new Map([...html.matchAll(/<h2[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => [unescape(m[2].replace(/<[^>]+>/g, "")).trim(), unescape(m[1])]));

/** File → day of its last commit. Needs the history: CI checks out with fetch-depth 0. */
function lastCommits(root: string): Map<string, string> {
  const days = new Map<string, string>();
  let day = "";
  for (const line of execFileSync("git", ["-c", "core.quotepath=off", "log", "--format=@%cs", "--name-only", "--", "content"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n")) {
    if (line.startsWith("@")) day = line.slice(1);
    else if (line && !days.has(line)) days.set(line, day);
  }
  return days;
}

if (import.meta.main) {
  const root = join(import.meta.dir, "..");
  const dist = join(root, ".output/public");
  const site = `https://digishareinc.github.io${(process.env.NUXT_APP_BASE_URL ?? "/").replace(/\/$/, "")}`;
  const days = lastCommits(root);
  // the two home pages are only buttons
  const files = [...new Glob("*/*/**/*.md").scanSync(join(root, "content"))].sort();
  const pages = files.flatMap((file) => {
    const html = join(dist, `${pageId(file)}.html`);
    if (!existsSync(html)) {
      console.warn(`not in the index: ${file} is not on the site (no page links to it)`);
      return [];
    }
    return toPage(file, readFileSync(join(root, "content", file), "utf8"), site, headings(readFileSync(html, "utf8")), days.get(`content/${file}`) ?? null);
  });
  // nuxt generate ends well even when every page failed
  if (!pages.length) throw new Error("no page was built");
  const hash = new Bun.CryptoHasher("sha256").update(JSON.stringify(pages)).digest("hex").slice(0, 16);
  writeFileSync(join(dist, "mcp-index.json"), JSON.stringify({ version: 1, hash, site, pages }));
  console.log(`mcp-index.json: ${pages.length} pages, ${pages.reduce((n, p) => n + p.sections.length, 0)} sections, ${hash}`);
}
