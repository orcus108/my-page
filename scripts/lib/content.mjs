import { promises as fs } from "node:fs";
import path from "node:path";
import { contentDir } from "./paths.mjs";
import { markdownToHtml } from "./markdown.mjs";

function toTitleCase(value) {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

export function parseFrontmatter(raw, { strict = true } = {}) {
  if (!raw.startsWith("---\n")) {
    return { attrs: {}, body: raw.trim() };
  }

  const end = raw.indexOf("\n---\n", 4);
  if (end === -1) {
    if (!strict) return { attrs: {}, body: raw.trim() };
    throw new Error("Invalid frontmatter block");
  }

  const block = raw.slice(4, end);
  const body = raw.slice(end + 5).trim();
  const attrs = {};

  for (const line of block.split("\n")) {
    if (!line.trim()) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    attrs[key] = value;
  }

  return { attrs, body };
}

export async function loadCollection(dir, type, { render = true } = {}) {
  const names = (await fs.readdir(dir)).filter((name) => name.endsWith(".md"));
  const items = [];

  for (const name of names) {
    const fullPath = path.join(dir, name);
    const raw = await fs.readFile(fullPath, "utf8");
    const { attrs, body } = parseFrontmatter(raw);

    const fallbackSlug = name.replace(/\.md$/, "");
    const slug = attrs.slug || fallbackSlug;
    const title = attrs.title || toTitleCase(slug);
    const date = attrs.date || "";

    items.push({
      type,
      slug,
      title,
      summary: attrs.summary || "",
      readTime: attrs.read_time || "",
      stack: attrs.stack || "",
      status: attrs.status || "",
      repo: attrs.repo || "",
      demo: attrs.demo || "",
      featured: attrs.featured === "true",
      order: attrs.order ? parseInt(attrs.order, 10) : null,
      image: attrs.image || "",
      banner: attrs.banner || "",
      date,
      updated: attrs.updated || "",
      body,
      htmlBody: render ? markdownToHtml(body) : undefined,
    });
  }

  return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function formatDate(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return dateInput;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function formatMonthYear(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return dateInput;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short" });
}

export async function loadLogs() {
  const logsFile = path.join(contentDir, "logs.md");
  try {
    const raw = await fs.readFile(logsFile, "utf8");
    const sections = raw.split(/^## /m).filter((s) => s.trim());
    return sections
      .map((section) => {
        const newlineIdx = section.indexOf("\n");
        if (newlineIdx === -1) return null;
        const timestamp = section.slice(0, newlineIdx).trim();
        const body = section.slice(newlineIdx + 1).trim();
        return timestamp && body ? { timestamp, body } : null;
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}
