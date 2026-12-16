import { promises as fs } from "node:fs";
import path from "node:path";
import { rootDir, cardsDir } from "./paths.mjs";
import { slugify } from "./identifiers.mjs";

const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
};

function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCharCode(parseInt(n, 16)));
}
const stripTags = (s) =>
  decodeEntities(String(s).replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
function extFromType(ct) {
  ct = (ct || "").toLowerCase();
  return ct.includes("png")
    ? "png"
    : ct.includes("webp")
      ? "webp"
      : ct.includes("gif")
        ? "gif"
        : ct.includes("svg")
          ? "svg"
          : "jpg";
}

async function downloadTo(srcUrl, filePathNoExt) {
  const r = await fetch(srcUrl, { headers: UA });
  if (!r.ok) throw new Error("image " + r.status);
  const ext = extFromType(r.headers.get("content-type"));
  const buf = Buffer.from(await r.arrayBuffer());
  for (const e of ["png", "jpg", "jpeg", "webp", "gif", "svg"])
    await fs.rm(`${filePathNoExt}.${e}`, { force: true });
  await fs.writeFile(`${filePathNoExt}.${ext}`, buf);
  return ext;
}

// remove non-content blocks substack injects into body_html (subscribe widgets, share
// buttons, paywalls, poll/podcast embeds, comment prompts). these nest <div>s, so match
// the opening tag then depth-scan to its real close — a plain regex can't pair nested divs.
const JUNK_BLOCK =
  /class="[^"]*\b(subscription-widget|subscribe-widget|button-wrapper|share|paywall|poll|podcast|audio|comments|footer|digest|preview-cta|cta-)[^"]*"/i;
const JUNK_COMPONENT = /data-component-name="(Subscribe|Share|Paywall|Comment|Poll|Audio|Podcast|Digest)/i;
function stripWidgets(html) {
  let out = html,
    i = 0;
  while (true) {
    const open = out.indexOf("<div", i);
    if (open === -1) break;
    const tagEnd = out.indexOf(">", open);
    if (tagEnd === -1) break;
    const tag = out.slice(open, tagEnd + 1);
    if (JUNK_BLOCK.test(tag) || JUNK_COMPONENT.test(tag)) {
      let depth = 1,
        j = tagEnd + 1;
      while (j < out.length && depth > 0) {
        const nextOpen = out.indexOf("<div", j);
        const nextClose = out.indexOf("</div>", j);
        if (nextClose === -1) {
          j = out.length;
          break;
        }
        if (nextOpen !== -1 && nextOpen < nextClose) {
          depth++;
          j = nextOpen + 4;
        } else {
          depth--;
          j = nextClose + 6;
        }
      }
      out = out.slice(0, open) + out.slice(j);
      i = open;
    } else {
      i = open + 4;
    }
  }
  return out;
}

function htmlToMarkdown(html, imgMap) {
  let s = html;
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|form)[\s\S]*?<\/\1>/gi, "");
  // substack wraps images in lightbox <a> tags (often around a <picture>); unwrap to the
  // inner <img> so it becomes a markdown image below instead of an empty [](href) link
  s = s.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (m, inner) => {
    const img = inner.match(/<img[^>]*>/i);
    return img ? img[0] : m;
  });
  // inline first so links/bold survive inside headings & list items
  s = s.replace(
    /<a[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    (_m, href, c) => `[${stripTags(c)}](${href})`,
  );
  s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t, c) => `**${stripTags(c)}**`);
  s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t, c) => `*${stripTags(c)}*`);
  // images -> markdown (mapped to local downloaded paths)
  s = s.replace(/<img[^>]*?src="([^"]+)"[^>]*>/gi, (m, src) => {
    const alt = (m.match(/alt="([^"]*)"/) || [, ""])[1];
    return `\n\n![${alt}](${imgMap[src] || src})\n\n`;
  });
  s = s.replace(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi, (_m, c) => `\n\n*${stripTags(c)}*\n\n`);
  // blocks
  s = s.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_m, c) => `\n\n# ${stripTags(c)}\n\n`);
  s = s.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_m, c) => `\n\n## ${stripTags(c)}\n\n`);
  s = s.replace(/<h[3-6][^>]*>([\s\S]*?)<\/h[3-6]>/gi, (_m, c) => `\n\n### ${stripTags(c)}\n\n`);
  s = s.replace(
    /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
    (_m, c) =>
      "\n\n" +
      stripTags(c)
        .split("\n")
        .map((l) => `> ${l}`)
        .join("\n") +
      "\n\n",
  );
  s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, c) => `\n- ${stripTags(c)}`);
  s = s.replace(/<\/(ul|ol)>/gi, "\n\n").replace(/<(ul|ol)[^>]*>/gi, "\n");
  s = s.replace(/<hr[^>]*>/gi, "\n\n---\n\n").replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<\/p>/gi, "\n\n").replace(/<p[^>]*>/gi, "");
  s = s.replace(/<[^>]+>/g, ""); // strip the rest
  return decodeEntities(s)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// the substack.com reader domain serves posts at /home/post/p-<id> (and similar),
// where the path is a numeric post id, not the publication slug. resolve those to the
// real publication url (e.g. https://you.substack.com/p/the-slug) before importing.
async function resolveSubstackUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return rawUrl;
  }
  if (!/(^|\.)substack\.com$/.test(u.hostname)) return rawUrl; // already a publication url or custom domain
  if (!/^(www\.)?substack\.com$/.test(u.hostname)) return rawUrl; // a *.substack.com publication is already canonical
  const idMatch = u.pathname.match(/(\d{4,})/);
  if (idMatch) {
    try {
      const r = await fetch(`https://substack.com/api/v1/posts/by-id/${idMatch[1]}`, {
        headers: { ...UA, Accept: "application/json" },
      });
      if (r.ok) {
        const j = await r.json();
        const canonical = (j && (j.post || j)).canonical_url;
        if (canonical) return canonical;
      }
    } catch {}
  }
  // fallback: follow the reader-page redirect to the canonical url
  try {
    const r = await fetch(rawUrl, { headers: UA });
    if (r.url && !/^https?:\/\/(www\.)?substack\.com\//.test(r.url)) return r.url;
  } catch {}
  return rawUrl;
}

export async function importSubstack(rawUrl) {
  rawUrl = await resolveSubstackUrl(rawUrl);
  const u = new URL(rawUrl);
  const parts = u.pathname.split("/").filter(Boolean);
  const pIdx = parts.indexOf("p");
  const urlSlug = (pIdx >= 0 ? parts[pIdx + 1] : parts[parts.length - 1]) || "";
  let post = null;
  try {
    const r = await fetch(`${u.origin}/api/v1/posts/${urlSlug}`, {
      headers: { ...UA, Accept: "application/json" },
    });
    if (r.ok) post = await r.json();
  } catch {}

  let title, subtitle, dateIso, bodyHtml, cover;
  if (post && post.body_html) {
    title = post.title;
    subtitle = post.subtitle || "";
    dateIso = post.post_date || "";
    bodyHtml = post.body_html;
    cover = post.cover_image || "";
  } else {
    // fallback: scrape og + main content
    const r = await fetch(rawUrl, { headers: UA });
    if (!r.ok) throw new Error("could not fetch article (" + r.status + ")");
    const html = await r.text();
    const og = (p) =>
      (html.match(new RegExp(`<meta[^>]+property="${p}"[^>]+content="([^"]*)"`, "i")) || [, ""])[1];
    title = decodeEntities(og("og:title") || "");
    subtitle = decodeEntities(og("og:description") || "");
    cover = og("og:image") || "";
    dateIso =
      (html.match(/"datePublished":"([^"]+)"/) || [, ""])[1] ||
      (html.match(/<meta[^>]+property="article:published_time"[^>]+content="([^"]+)"/i) || [, ""])[1];
    const cm =
      html.match(/<div class="body markup"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
      html.match(/class="available-content"[^>]*>([\s\S]*?)<div class="(?:subscribe|paywall)/i);
    bodyHtml = cm ? cm[1] : "";
    if (!title && !bodyHtml) throw new Error("couldn't parse this page — is it a public Substack post?");
  }

  bodyHtml = stripWidgets(bodyHtml);
  const slug = slugify(urlSlug || title);
  const srcs = [...bodyHtml.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((m) => m[1]);
  const imgMap = {};
  if (srcs.length) {
    const dir = path.join(rootDir, "images", "posts", slug);
    await fs.mkdir(dir, { recursive: true });
    let i = 0;
    for (const src of srcs) {
      try {
        const ext = await downloadTo(src, path.join(dir, String(i)));
        imgMap[src] = `images/posts/${slug}/${i}.${ext}`;
        i++;
      } catch {}
    }
  }
  const body = htmlToMarkdown(bodyHtml, imgMap);

  let cardImage = null;
  if (cover) {
    try {
      await fs.mkdir(cardsDir, { recursive: true });
      const ext = await downloadTo(cover, path.join(cardsDir, slug));
      cardImage = `/card-image/${slug}.${ext}?t=${Date.now()}`;
    } catch {}
  }

  const words = body.split(/\s+/).filter(Boolean).length;
  const read_time = `${Math.max(1, Math.round(words / 200))} min read`;
  return {
    fields: {
      title: title || slug,
      slug,
      summary: subtitle,
      date: (dateIso || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
      read_time,
    },
    body,
    cardImage,
  };
}
