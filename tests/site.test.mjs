import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseFrontmatter } from "../scripts/lib/content.mjs";
import { markdownToHtml } from "../scripts/lib/markdown.mjs";
import { normalCapitalizationHtml } from "../scripts/lib/site-text.mjs";
import { renderSite } from "../scripts/site.mjs";

test("frontmatter keeps colons in values and ignores body separators", () => {
  const raw = "---\ntitle: Example: one\nrepo: https://example.org\n---\nBody\n---\nEnd";
  assert.deepEqual(parseFrontmatter(raw), {
    attrs: { title: "Example: one", repo: "https://example.org" },
    body: "Body\n---\nEnd",
  });
});

test("the dashboard can open incomplete frontmatter that would fail a build", () => {
  const raw = "---\ntitle: Draft";
  assert.throws(() => parseFrontmatter(raw), /Invalid frontmatter/);
  assert.deepEqual(parseFrontmatter(raw, { strict: false }), { attrs: {}, body: raw });
});

test("Markdown preserves inline code and distinguishes local and external links", () => {
  const html = markdownToHtml("`<tag>` [local](/about/) [web](https://example.org)");
  assert.match(html, /<code>&lt;tag&gt;<\/code>/);
  assert.ok(html.includes('<a href="/about/">local</a>'));
  assert.ok(html.includes('<a href="https://example.org" target="_blank" rel="noopener noreferrer">web</a>'));
});

test("capitalization leaves HTML attributes untouched", () => {
  assert.equal(normalCapitalizationHtml('<a href="/ai/">ai in india</a>'), '<a href="/ai/">AI in India</a>');
});

test("the production build emits each sitemap page and preserves the client assets", async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "pers-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const entries = await renderSite(root);
  const sitemap = await fs.readFile(path.join(root, "sitemap.xml"), "utf8");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  assert.deepEqual(
    urls,
    entries.map((entry) => entry.path),
  );
  for (const route of ["/", "/about/", "/writing/", "/projects/", "/experiments/"]) {
    assert.ok(urls.includes(route), route);
  }
  for (const route of urls) {
    const file = route.endsWith("/") ? route + "index.html" : route;
    const html = await fs.readFile(path.join(root, file), "utf8");
    assert.match(html, /<!doctype html>/i, route);
    assert.ok(html.includes('rel="canonical"'), route);
  }
  for (const name of ["pers.css", "pers.js"]) {
    assert.deepEqual(
      await fs.readFile(path.join(root, "assets", name)),
      await fs.readFile(new URL("../scripts/assets/" + name, import.meta.url)),
    );
  }
});
