import { promises as fs } from "node:fs";
import path from "node:path";
import { SITE_CONFIG, resolveSiteUrl } from "./site-config.mjs";

const SITE_URL = resolveSiteUrl();
function absoluteUrl(input = "/") {
  const raw = String(input || "/").trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw === "/" || raw === "") return `${SITE_URL}/`;
  const cleaned = raw.replace(/^(\.\.\/)+/, "").replace(/^\.?\//, "");
  return `${SITE_URL}/${cleaned}`;
}

function isoDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function xmlEscape(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function writeFavicon(root) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0c0c0c"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="700" fill="#ffffff">vm</text></svg>`;
  await fs.writeFile(path.join(root, "favicon.svg"), svg, "utf8");
}

export async function writeRobots(root) {
  const robots = `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: GPTBot
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml")}
`;
  await fs.writeFile(path.join(root, "robots.txt"), robots, "utf8");
}

export async function writeIndexNowKey(root) {
  await fs.writeFile(path.join(root, `${SITE_CONFIG.indexNowKey}.txt`), SITE_CONFIG.indexNowKey, "utf8");
}

export async function writeSitemap(root, entries) {
  const unique = new Map();
  for (const entry of entries) {
    if (!entry || !entry.path) continue;
    unique.set(absoluteUrl(entry.path), entry);
  }
  const urls = [...unique.entries()]
    .map(([loc, entry]) => {
      const images = [...new Set(entry.images || [])]
        .filter(Boolean)
        .map((image) => `<image:image><image:loc>${xmlEscape(absoluteUrl(image))}</image:loc></image:image>`)
        .join("");
      const lastmod = entry.lastmod ? `<lastmod>${xmlEscape(isoDate(entry.lastmod))}</lastmod>` : "";
      return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod}${images}</url>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
  await fs.writeFile(path.join(root, "sitemap.xml"), xml, "utf8");
}
