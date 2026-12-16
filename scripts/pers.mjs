import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { SITE_CONFIG } from "./lib/site-config.mjs";
import { normalCapitalization } from "./lib/site-text.mjs";

// Projects are hidden from the live site for now. Set to true to bring back the
// nav link, the home page section and every page under projects/.
const SHOW_PROJECTS = false;
const EMAIL = SITE_CONFIG.email;
const X_URL = SITE_CONFIG.profiles.x;
const GH_URL = SITE_CONFIG.profiles.github;
const LINKEDIN_URL = SITE_CONFIG.profiles.linkedin;
const WORKPRINT_VIDEO = "../assets/workprint-demo.mp4";
const DEFAULT_DESCRIPTION = SITE_CONFIG.description;

const MARK_START = [
  [20.2, 17.8],
  [19.6, 40.7],
  [21.7, 71.6],
  [31, 84.7],
  [33.2, 88.2],
  [35.5, 87.6],
  [37.6, 84.2],
  [49.6, 62],
  [62, 35],
  [73.7, 10.3],
  [44.8, 100.8],
  [50, 88.6],
  [63, 57.8],
  [69.2, 47.9],
  [71.1, 44.6],
  [73.7, 45.2],
  [74.3, 48.3],
  [75.6, 53.7],
  [73.3, 75.4],
  [75.6, 79.1],
  [77, 81.5],
  [79.5, 79.3],
  [81.5, 76.8],
  [87.5, 65.5],
  [98.5, 44.6],
  [105.3, 47.3],
  [103, 67],
  [91.5, 104],
  [98.7, 115.6],
].flat();
// Same output as markPath() in the client script, so the logo paints before any JS runs.
const MARK_START_D = (() => {
  const v = MARK_START;
  const parts = ["M" + v[0] + " " + v[1]];
  for (let i = 2; i < 20; i += 6) parts.push("C" + v.slice(i, i + 6).join(" "));
  parts.push("M" + v[20] + " " + v[21]);
  for (let i = 22; i < 58; i += 6) parts.push("C" + v.slice(i, i + 6).join(" "));
  return parts.join(" ");
})();

const css = await fs.readFile(new URL("./assets/pers.css", import.meta.url), "utf8");
const js = await fs.readFile(new URL("./assets/pers.js", import.meta.url), "utf8");
function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function absoluteUrl(siteUrl, pathname = "/") {
  const base = String(siteUrl || "https://vedantmisra.dev").replace(/\/+$/, "");
  if (/^https?:\/\//i.test(pathname)) return pathname;
  return `${base}/${String(pathname).replace(/^\/+/, "")}`;
}

function xmlEsc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function isoDate(value) {
  const raw = String(value || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
}

function latestDate(items) {
  return (
    items
      .flatMap((item) => [isoDate(item.updated), isoDate(item.date)])
      .filter(Boolean)
      .sort()
      .at(-1) || ""
  );
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function jsonLd(data) {
  const items = (Array.isArray(data) ? data : [data]).filter(Boolean);
  if (!items.length) return "";
  return `<script type="application/ld+json">${JSON.stringify(items.length === 1 ? items[0] : { "@context": "https://schema.org", "@graph": items }).replaceAll("<", "\\u003c")}</script>`;
}

function breadcrumb(siteUrl, items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(siteUrl, item.path),
    })),
  };
}

function header(depth, active) {
  const root = "../".repeat(depth);
  const home = root || "./";
  return `<header class="header"><a class="mark" href="${home}" aria-label="Vedant Misra home"><svg class="mark-motion" viewBox="0 0 128 128" aria-hidden="true"><path class="mark-motion-path" d="${MARK_START_D}"></path></svg><img class="mark-static" src="${root}assets/vm-mark.png" alt="" width="54" height="54"></a><nav class="nav" aria-label="Primary"><a href="${root}writing/"${active === "writing" ? ' aria-current="page"' : ""}>writing</a>${SHOW_PROJECTS ? `<a href="${root}projects/"${active === "projects" ? ' aria-current="page"' : ""}>projects</a>` : ""}<a href="${root}experiments/"${active === "experiments" ? ' aria-current="page"' : ""}>experiments</a><a href="${root}about/"${active === "about" ? ' aria-current="page"' : ""}>about</a><a href="mailto:${EMAIL}"${active === "contact" ? ' aria-current="page"' : ""}>contact</a></nav></header>`;
}

function subFooter(depth) {
  const root = "../".repeat(depth);
  return `<footer class="sub-footer"><span><span class="desktop-only">Junior @ IIT Madras · Building across AI, product, and design</span><span class="mobile-only">Junior at IIT Madras</span></span><span class="sub-footer-socials"><a href="mailto:${EMAIL}" aria-label="Email"><span class="contact-mark" aria-hidden="true">@</span></a><a href="${X_URL}" aria-label="X" target="_blank" rel="noopener noreferrer"><img src="${root}assets/email.png" alt=""></a></span></footer>`;
}

const JS_VERSION = createHash("sha256").update(js).digest("hex").slice(0, 10);
const MINIFIED_CSS = css.replace(/\n\s*/g, "").trim();
// Inlined so first paint needs no stylesheet round trip; the font url is rewritten to be page-relative.
function inlineCss(root) {
  return MINIFIED_CSS.replace('url("geist-latin.woff2")', `url("${root}assets/geist-latin.woff2")`);
}
// Fetch same-origin pages ahead of time and prerender on hover/touch so navigation feels instant.
const SPECULATION_RULES = `<script type="speculationrules">${JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          { not: { href_matches: "/assets/*" } },
          { not: { selector_matches: "[target=_blank]" } },
        ],
      },
      eagerness: "eager",
    },
  ],
  prerender: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          { not: { href_matches: "/assets/*" } },
          { not: { selector_matches: "[target=_blank]" } },
        ],
      },
      eagerness: "moderate",
    },
  ],
})}</script>`;
// Load analytics only once a prerendered page is actually shown, so speculative loads are not counted as views.
const ANALYTICS = `<script>(function(){function l(){var s=document.createElement("script");s.defer=true;s.src="/_vercel/insights/script.js";document.body.appendChild(s)}if(document.prerendering)document.addEventListener("prerenderingchange",l,{once:true});else l()})()</script>`;

function shell({
  title,
  body,
  depth = 0,
  active = "",
  includeHeader = true,
  footer = false,
  description = DEFAULT_DESCRIPTION,
  pathName = "/",
  siteUrl,
  image = "/assets/social-card.png",
  ogType = "website",
  publishedTime = "",
  modifiedTime = "",
  feedPath = "/feed.xml",
  structuredData = [],
}) {
  const root = "../".repeat(depth);
  const fullTitle =
    title === "Vedant Misra" ? "Vedant Misra | Product builder making AI useful" : `${title} | Vedant Misra`;
  const canonical = absoluteUrl(siteUrl, pathName);
  const socialImage = absoluteUrl(siteUrl, image);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(fullTitle)}</title><meta name="description" content="${esc(description)}"><meta name="author" content="${esc(SITE_CONFIG.name)}"><meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"><link rel="canonical" href="${esc(canonical)}"><link rel="alternate" type="application/atom+xml" title="Writing by Vedant Misra" href="${esc(absoluteUrl(siteUrl, feedPath))}"><link rel="icon" href="${root}favicon.svg" type="image/svg+xml"><meta property="og:site_name" content="${esc(SITE_CONFIG.name)}"><meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${esc(ogType)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(socialImage)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Vedant Misra, product builder"><meta property="og:locale" content="${esc(SITE_CONFIG.locale)}">${publishedTime ? `<meta property="article:published_time" content="${esc(publishedTime)}">` : ""}${modifiedTime ? `<meta property="article:modified_time" content="${esc(modifiedTime)}">` : ""}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:creator" content="${esc(SITE_CONFIG.twitterHandle)}"><meta name="twitter:title" content="${esc(fullTitle)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(socialImage)}"><meta name="twitter:image:alt" content="Vedant Misra, product builder">${jsonLd(structuredData)}<link rel="preload" href="${root}assets/geist-latin.woff2" as="font" type="font/woff2" crossorigin><style>${inlineCss(root)}</style>${SPECULATION_RULES}</head><body><div class="site${footer ? " has-sub-footer" : ""}">${includeHeader ? header(depth, active) : ""}${body}${footer ? subFooter(depth) : ""}</div><script defer src="${root}assets/pers.js?v=${JS_VERSION}"></script>${ANALYTICS}</body></html>`;
}

async function writeAtomFeed({ out, posts, siteUrl, route }) {
  const updated = latestDate(posts) || "2026-01-01";
  const entries = posts
    .map((post) => {
      const postPath = route(`writing/${post.slug}.html`);
      const url = absoluteUrl(siteUrl, postPath);
      const published = isoDate(post.date) || updated;
      const modified = isoDate(post.updated) || published;
      return `<entry><title>${xmlEsc(normalCapitalization(post.title))}</title><id>${xmlEsc(url)}</id><link href="${xmlEsc(url)}"/><published>${published}T00:00:00Z</published><updated>${modified}T00:00:00Z</updated><author><name>Vedant Misra</name><uri>${xmlEsc(absoluteUrl(siteUrl, route("about/")))}</uri></author><summary>${xmlEsc(normalCapitalization(post.summary || "Essay by Vedant Misra"))}</summary></entry>`;
    })
    .join("\n  ");
  const feedUrl = absoluteUrl(siteUrl, route("feed.xml"));
  const homeUrl = absoluteUrl(siteUrl, route());
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Writing by Vedant Misra</title>
  <id>${xmlEsc(homeUrl)}</id>
  <link href="${xmlEsc(homeUrl)}"/>
  <link href="${xmlEsc(feedUrl)}" rel="self" type="application/atom+xml"/>
  <updated>${updated}T00:00:00Z</updated>
  <author><name>Vedant Misra</name><uri>${xmlEsc(absoluteUrl(siteUrl, route("about/")))}</uri></author>
  ${entries}
</feed>
`;
  await fs.writeFile(path.join(out, "feed.xml"), xml, "utf8");
}

async function writeAssets({ out, assets, rootDir }) {
  await fs.mkdir(assets, { recursive: true });
  for (const dir of ["writing", ...(SHOW_PROJECTS ? ["projects"] : []), "about"])
    await fs.mkdir(path.join(out, dir), { recursive: true });
  await fs.writeFile(path.join(assets, "pers.css"), css);
  await fs.writeFile(path.join(assets, "pers.js"), js);
  const sourceAssets = path.join(rootDir, "content", "preview", "pers-assets");
  for (const name of [
    "x.png",
    "github.png",
    "geist-latin.woff2",
    "workprint-demo.mp4",
    "workprint-demo-poster.jpg",
  ])
    await fs.copyFile(path.join(sourceAssets, name), path.join(assets, name));
  // vm-mark renders at 28px at most and email.png at 18px; ship 3x versions instead of the 664px/320px originals.
  await sharp(path.join(sourceAssets, "vm-mark.png"))
    .resize(84, 84, { kernel: "lanczos3" })
    .png({ compressionLevel: 9, palette: false })
    .toFile(path.join(assets, "vm-mark.png"));
  await sharp(path.join(sourceAssets, "email.png"))
    .resize(54, 54, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toFile(path.join(assets, "email.png"));
  const socialSvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#fff"/><text x="150" y="267" font-family="Arial,Helvetica,sans-serif" font-size="64" font-weight="600" fill="#000">Vedant Misra</text><text x="150" y="335" font-family="Arial,Helvetica,sans-serif" font-size="32" fill="#555">product builder making powerful AI useful</text><text x="150" y="484" font-family="Arial,Helvetica,sans-serif" font-size="24" fill="#777">IIT Madras · Hyderabad, India</text></svg>`;
  await sharp(Buffer.from(socialSvg)).png().toFile(path.join(assets, "social-card.png"));
}

async function writeHome({
  out,
  siteUrl,
  route,
  personId,
  websiteId,
  sitemapEntries,
  posts,
  person,
  latestSiteDate,
}) {
  const homeWritingSlugs = ["what-should-software-look-like-now", "the-work-and-the-worker", "broke-countries-build-different"];
  const latestWriting = homeWritingSlugs
    .map((slug) => posts.find((post) => post.slug === slug))
    .filter(Boolean);
  const homeWritingLinks = latestWriting
    .map(
      (post) =>
        `<li><a href="writing/${esc(post.slug)}.html">${esc(normalCapitalization(post.title))}</a></li>`,
    )
    .join("");
  const home = `<main class="home">${header(0, "contact")}<div class="home-intro"><div class="identity"><h1>Vedant Misra</h1><p>Product builder</p></div><div class="statement"><p>There is a growing gap between what AI can do and what most people can actually get out of it.</p><p>I build in that gap, starting with what people need and working backwards to make powerful technology feel obvious to use.</p><p>If you’re working on the same problem, <a href="mailto:${EMAIL}">let’s talk!</a></p><div class="socials"><a href="mailto:${EMAIL}">email</a><span class="separator" aria-hidden="true">·</span><a href="${X_URL}" target="_blank" rel="noopener noreferrer">x (twitter)</a><span class="separator" aria-hidden="true">·</span><a href="${LINKEDIN_URL}" target="_blank" rel="noopener noreferrer">linkedin</a></div></div></div><section class="home-section writing"><h2>Writing</h2><div><p class="section-note">Things I’ve been thinking about</p><ul class="link-list">${homeWritingLinks}</ul></div></section>${SHOW_PROJECTS ? `<section class="home-section projects"><h2>Projects</h2><div><p class="section-note">What I’ve been building</p><ul class="link-list"><li><a href="projects/workprint.html">Workprint</a></li><li><a href="projects/sakhi.html">Sakhi</a></li><li><a href="projects/friday.html">Friday</a></li></ul></div></section>` : ""}<footer class="home-footer"><span><span class="desktop-only">Junior @ IIT Madras · Building across AI, product, and design</span><span class="mobile-only">Junior at IIT Madras</span></span><span>Hyderabad, India</span></footer></main>`;
  const homeDescription =
    "Vedant Misra is an IIT Madras student and product builder creating consumer-facing AI products, including Workprint, Friday, and Sakhi.";
  await fs.writeFile(
    path.join(out, "index.html"),
    shell({
      title: "Vedant Misra",
      body: home,
      includeHeader: false,
      description: homeDescription,
      pathName: route(),
      feedPath: route("feed.xml"),
      siteUrl,
      image: route("assets/social-card.png"),
      structuredData: [
        person,
        {
          "@type": "WebSite",
          "@id": websiteId,
          url: absoluteUrl(siteUrl, route()),
          name: "Vedant Misra",
          description: homeDescription,
          inLanguage: SITE_CONFIG.language,
          publisher: { "@id": personId },
        },
        {
          "@type": "WebPage",
          "@id": `${absoluteUrl(siteUrl, route())}#webpage`,
          url: absoluteUrl(siteUrl, route()),
          name: "Vedant Misra",
          description: homeDescription,
          about: { "@id": personId },
          isPartOf: { "@id": websiteId },
          inLanguage: SITE_CONFIG.language,
        },
      ],
    }),
  );
  sitemapEntries.push({ path: route(), lastmod: latestSiteDate });
}

async function writeWriting({
  out,
  siteUrl,
  route,
  personId,
  websiteId,
  sitemapEntries,
  posts,
  latestPostDate,
  persMarkdown,
}) {
  const writingRows = posts
    .map((post) => {
      const published = String(post.date || "").slice(0, 10);
      const meta = [published ? formatDate(published) : "", post.readTime || ""].filter(Boolean).join(" · ");
      // The preview card sits in the row, pushed left into the empty column, so it
      // appears level with the title being hovered.
      const preview = `<div class="writing-preview-card" aria-hidden="true"><p>${esc(normalCapitalization(post.summary))}</p>${meta ? `<span>${esc(meta)}</span>` : ""}</div>`;
      return `<li><a href="${esc(post.slug)}.html"><span>${esc(normalCapitalization(post.title))}</span><span class="collection-item-summary"><span>${esc(normalCapitalization(post.summary))}</span></span></a>${preview}</li>`;
    })
    .join("");
  const writingDescription =
    "Essays by Vedant Misra on artificial intelligence, product building, technology, human identity, healthcare, and building from India.";
  await fs.writeFile(
    path.join(out, "writing", "index.html"),
    shell({
      title: "Writing",
      depth: 1,
      active: "writing",
      footer: true,
      description: writingDescription,
      pathName: route("writing/"),
      feedPath: route("feed.xml"),
      siteUrl,
      image: route("assets/social-card.png"),
      structuredData: [
        {
          "@type": "CollectionPage",
          url: absoluteUrl(siteUrl, route("writing/")),
          name: "Writing by Vedant Misra",
          description: writingDescription,
          author: { "@id": personId },
          isPartOf: { "@id": websiteId },
          inLanguage: SITE_CONFIG.language,
        },
        breadcrumb(siteUrl, [
          { name: "Home", path: route() },
          { name: "Writing", path: route("writing/") },
        ]),
      ],
      body: `<main class="page collection writing-collection"><h1>Writing</h1><div><p class="collection-note">Things I’ve been thinking about</p><ul class="collection-list">${writingRows}</ul></div></main>`,
    }),
  );
  sitemapEntries.push({ path: route("writing/"), lastmod: latestPostDate });
  for (const post of posts) {
    const published = String(post.date || "").slice(0, 10);
    const modified = isoDate(post.updated) || published;
    const postPath = route(`writing/${post.slug}.html`);
    const postDescription = `${normalCapitalization(post.summary)}. An essay by Vedant Misra on AI, technology, and society.`;
    const body = `<main class="page article-layout"><header class="detail-intro"><h1>${esc(normalCapitalization(post.title))}</h1><p>${esc(normalCapitalization(post.summary))}</p><time datetime="${esc(published)}">${esc(formatDate(published))}</time></header><article class="article"><div class="prose">${persMarkdown(post.body)}</div><a class="back" href="./">← All Writing</a></article></main>`;
    const blogPosting = {
      "@type": "BlogPosting",
      "@id": `${absoluteUrl(siteUrl, postPath)}#article`,
      url: absoluteUrl(siteUrl, postPath),
      headline: post.title,
      description: postDescription,
      image: absoluteUrl(siteUrl, route("assets/social-card.png")),
      datePublished: published,
      dateModified: modified,
      author: { "@id": personId },
      publisher: { "@id": personId },
      mainEntityOfPage: absoluteUrl(siteUrl, postPath),
      inLanguage: SITE_CONFIG.language,
      isAccessibleForFree: true,
      isPartOf: { "@id": websiteId },
      keywords: ["artificial intelligence", "technology", "India", post.title],
    };
    await fs.writeFile(
      path.join(out, "writing", `${post.slug}.html`),
      shell({
        title: post.title,
        body,
        depth: 1,
        active: "writing",
        footer: true,
        description: postDescription,
        pathName: postPath,
        feedPath: route("feed.xml"),
        siteUrl,
        image: route("assets/social-card.png"),
        ogType: "article",
        publishedTime: published,
        modifiedTime: modified,
        structuredData: [
          blogPosting,
          breadcrumb(siteUrl, [
            { name: "Home", path: route() },
            { name: "Writing", path: route("writing/") },
            { name: post.title, path: postPath },
          ]),
        ],
      }),
    );
    sitemapEntries.push({ path: postPath, lastmod: modified });
  }
}

async function writeProjects({
  out,
  siteUrl,
  route,
  personId,
  websiteId,
  sitemapEntries,
  rootDir,
  projects,
  persMarkdown,
}) {
  const workprintBody = await fs.readFile(path.join(rootDir, "content", "preview", "workprint.md"), "utf8");
  const persProjects = [
    {
      title: "Workprint",
      slug: "workprint",
      summary: "a private story inbox for builders",
      date: "2026-07-18",
      body: workprintBody,
    },
    ...projects,
  ];
  const mainSlugs = ["workprint", "sakhi", "friday"];
  const mainProjects = mainSlugs
    .map((slug) => persProjects.find((project) => project.slug === slug))
    .filter(Boolean);
  const miscProjects = persProjects.filter((project) => !mainSlugs.includes(project.slug));
  const projectLinks = (items) =>
    items
      .map(
        (project) =>
          `<li><a href="${esc(project.slug)}.html">${esc(normalCapitalization(project.title))}</a></li>`,
      )
      .join("");
  const miscNote =
    "From the early days of my building journey. Clippy was my first macOS app. Odds was my first app with real users. Image Cartoonification was my first time implementing a research paper. CatGPT was the first website I deployed on the internet. They might seem small, but each carried an important learning.";
  const projectsDescription =
    "Products and experiments built by Vedant Misra, including Workprint, Friday, Sakhi, Clippy, and other applied AI projects.";
  await fs.writeFile(
    path.join(out, "projects", "index.html"),
    shell({
      title: "Projects",
      depth: 1,
      active: "projects",
      footer: true,
      description: projectsDescription,
      pathName: route("projects/"),
      feedPath: route("feed.xml"),
      siteUrl,
      image: route("assets/social-card.png"),
      structuredData: [
        {
          "@type": "CollectionPage",
          url: absoluteUrl(siteUrl, route("projects/")),
          name: "Projects by Vedant Misra",
          description: projectsDescription,
          creator: { "@id": personId },
          isPartOf: { "@id": websiteId },
          inLanguage: SITE_CONFIG.language,
        },
        breadcrumb(siteUrl, [
          { name: "Home", path: route() },
          { name: "Projects", path: route("projects/") },
        ]),
      ],
      body: `<main class="page collection projects-collection"><h1>Projects</h1><div><p class="collection-note">What I’ve been building</p><section class="collection-group"><ul class="collection-list">${projectLinks(mainProjects)}</ul></section><details class="collection-group misc-disclosure"><summary>Misc</summary><div class="misc-disclosure-content"><p class="collection-group-note">${miscNote}</p><ul class="collection-list">${projectLinks(miscProjects)}</ul></div></details></div></main>`,
    }),
  );
  sitemapEntries.push({ path: route("projects/"), lastmod: latestDate(persProjects) });
  const applicationCategories = {
    workprint: "ProductivityApplication",
    friday: "UtilitiesApplication",
    clippy: "UtilitiesApplication",
    sakhi: "HealthApplication",
    odds: "GameApplication",
    catgpt: "EntertainmentApplication",
    cartoonification: "MultimediaApplication",
    "llm-from-scratch": "DeveloperApplication",
  };
  for (const project of persProjects) {
    const projectPath = route(`projects/${project.slug}.html`);
    const projectDescription = `${project.title} is ${project.summary}, built by Vedant Misra as part of his product and software work.`;
    const demo =
      project.slug === "workprint"
        ? `<figure class="project-demo"><video controls playsinline preload="metadata" poster="../assets/workprint-demo-poster.jpg" aria-label="Workprint Product Demo"><source src="${WORKPRINT_VIDEO}" type="video/mp4">Your browser cannot play the Workprint demo. <a href="${WORKPRINT_VIDEO}">Open the video</a>.</video></figure>`
        : "";
    const body = `<main class="page article-layout"><header class="detail-intro"><h1>${esc(normalCapitalization(project.title))}</h1><p>${esc(normalCapitalization(project.summary))}</p></header><article class="article">${demo}<div class="prose">${persMarkdown(project.body)}</div><a class="back" href="./">← All Projects</a></article></main>`;
    const projectDate = String(project.date || "").slice(0, 10);
    const projectModified = isoDate(project.updated) || projectDate;
    const projectSchema = {
      "@type": "SoftwareApplication",
      "@id": `${absoluteUrl(siteUrl, projectPath)}#project`,
      url: absoluteUrl(siteUrl, projectPath),
      name: project.title,
      description: projectDescription,
      image: absoluteUrl(
        siteUrl,
        project.slug === "workprint"
          ? route("assets/workprint-demo-poster.jpg")
          : route("assets/social-card.png"),
      ),
      applicationCategory: applicationCategories[project.slug] || "SoftwareApplication",
      creator: { "@id": personId },
      author: { "@id": personId },
      mainEntityOfPage: absoluteUrl(siteUrl, projectPath),
      inLanguage: SITE_CONFIG.language,
      isAccessibleForFree: true,
      isPartOf: { "@id": websiteId },
    };
    if (["friday", "clippy"].includes(project.slug)) projectSchema.operatingSystem = "macOS";
    if (project.slug === "sakhi") projectSchema.operatingSystem = "Android, iOS, Web";
    if (/^\d{4}-\d{2}-\d{2}$/.test(projectDate)) projectSchema.dateCreated = projectDate;
    if (projectModified) projectSchema.dateModified = projectModified;
    if (project.repo) projectSchema.codeRepository = project.repo;
    if (project.demo) projectSchema.sameAs = project.demo;
    if (project.slug === "workprint")
      projectSchema.codeRepository = "https://github.com/orcus108/openai-buildweek-hyd-workprint";
    const projectStructuredData = [projectSchema];
    if (project.slug === "workprint")
      projectStructuredData.push({
        "@type": "VideoObject",
        name: "Workprint product demo",
        description:
          "A 51-second demonstration of Workprint reconstructing a builder's work and turning an evidence-backed moment into a story.",
        thumbnailUrl: absoluteUrl(siteUrl, route("assets/workprint-demo-poster.jpg")),
        uploadDate: "2026-07-18",
        duration: "PT51S",
        contentUrl: absoluteUrl(siteUrl, route("assets/workprint-demo.mp4")),
        embedUrl: absoluteUrl(siteUrl, projectPath),
      });
    projectStructuredData.push(
      breadcrumb(siteUrl, [
        { name: "Home", path: route() },
        { name: "Projects", path: route("projects/") },
        { name: project.title, path: projectPath },
      ]),
    );
    await fs.writeFile(
      path.join(out, "projects", `${project.slug}.html`),
      shell({
        title: project.title,
        body,
        depth: 1,
        active: "projects",
        footer: true,
        description: projectDescription,
        pathName: projectPath,
        feedPath: route("feed.xml"),
        siteUrl,
        image:
          project.slug === "workprint"
            ? route("assets/workprint-demo-poster.jpg")
            : route("assets/social-card.png"),
        structuredData: projectStructuredData,
      }),
    );
    sitemapEntries.push({ path: projectPath, lastmod: projectModified });
  }
}

async function writeAbout({
  out,
  siteUrl,
  route,
  personId,
  websiteId,
  sitemapEntries,
  assets,
  outputDir,
  highlights,
  person,
}) {
  await fs.mkdir(path.join(assets, "highlights"), { recursive: true });
  const logoSrc = new Map();
  for (const item of highlights) {
    const rel = item.image.replace(/\.png$/i, ".webp");
    const name = path.basename(rel);
    try {
      await sharp(path.join(out, rel))
        .resize(156, 156, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 90 })
        .toFile(path.join(assets, "highlights", name));
      logoSrc.set(item.image, `assets/highlights/${name}`);
    } catch {
      logoSrc.set(item.image, rel);
    }
  }
  const milestoneRows = highlights
    .slice()
    .reverse()
    .map((item, index) => {
      const noteId = `milestone-note-${index}`;
      const logo = item.note
        ? `<button class="milestone-logo" type="button" aria-expanded="false" aria-controls="${noteId}" aria-label="Show note for ${esc(normalCapitalization(item.title))}"><img src="${outputDir ? "../../" : "../"}${esc(logoSrc.get(item.image))}" alt="" width="52" height="52" decoding="async"></button>`
        : `<div class="milestone-logo"><img src="${outputDir ? "../../" : "../"}${esc(logoSrc.get(item.image))}" alt="" width="52" height="52" decoding="async"></div>`;
      const note = item.note
        ? `<div class="milestone-note" id="${noteId}"><div>${esc(normalCapitalization(item.note))}</div></div>`
        : "";
      return `<div class="milestone">${logo}<div class="milestone-copy"><div class="milestone-date">${esc(item.date)}</div><div class="milestone-title">${esc(normalCapitalization(item.title))}</div>${note}</div></div>`;
    })
    .join("");
  const aboutIntro = `<section class="about-intro"><p>I’m a product-first builder and junior at IIT Madras. I care about the gap between what AI can do in labs and what most people can actually use in everyday life.</p><p>I start with people, then work backwards into technology. Right now, I’m building consumer-facing AI products from India, with a focus on making powerful systems feel obvious, useful, and trustworthy.</p></section>`;
  const aboutHighlights = `<section class="about-highlights about-highlights-only"><div class="about-highlights-head"><h2>Highlights</h2><span class="about-highlights-hint"><span class="desktop-only">hover to read more</span><span class="mobile-only">tap to read more</span></span></div><div class="milestones">${milestoneRows}</div></section>`;
  const aboutDescription =
    "About Vedant Misra, an IIT Madras student and product-first builder making consumer-facing AI products from India.";
  await fs.writeFile(
    path.join(out, "about", "index.html"),
    shell({
      title: "About",
      depth: 1,
      active: "about",
      footer: true,
      description: aboutDescription,
      pathName: route("about/"),
      feedPath: route("feed.xml"),
      siteUrl,
      image: route("assets/social-card.png"),
      structuredData: [
        person,
        {
          "@type": "ProfilePage",
          "@id": `${absoluteUrl(siteUrl, route("about/"))}#profile`,
          url: absoluteUrl(siteUrl, route("about/")),
          name: "About Vedant Misra",
          description: aboutDescription,
          mainEntity: { "@id": personId },
          isPartOf: { "@id": websiteId },
          inLanguage: SITE_CONFIG.language,
        },
        breadcrumb(siteUrl, [
          { name: "Home", path: route() },
          { name: "About", path: route("about/") },
        ]),
      ],
      body: `<main class="page collection about-collection"><div><h1>About</h1><div class="socials about-side-socials"><a href="mailto:${EMAIL}">email</a><span class="separator" aria-hidden="true">·</span><a href="${X_URL}" target="_blank" rel="noopener noreferrer">x (twitter)</a><span class="separator" aria-hidden="true">·</span><a href="${LINKEDIN_URL}" target="_blank" rel="noopener noreferrer">linkedin</a></div></div><div>${aboutIntro}${aboutHighlights}</div></main>`,
    }),
  );
  sitemapEntries.push({ path: route("about/") });
}

async function writeExperiments({
  out,
  siteUrl,
  route,
  personId,
  websiteId,
  sitemapEntries,
  rootDir,
  renderMarkdown,
  outputDir,
}) {
  // Each experiment is a self-contained page, content/experiments/<slug>.html, served at experiments/<slug>/app/.
  // Its notes, content/experiments/<slug>.md, become experiments/<slug>/, with the experiment live at the top.
  // The experiments page and each notes page show the experiment in an iframe with ?embed.
  const experimentsDir = path.join(rootDir, "content", "experiments");
  const experiments = JSON.parse(await fs.readFile(path.join(experimentsDir, "experiments.json"), "utf8"));
  for (const experiment of experiments) {
    await fs.mkdir(path.join(out, "experiments", experiment.slug, "app"), { recursive: true });
    await fs.copyFile(
      path.join(experimentsDir, `${experiment.slug}.html`),
      path.join(out, "experiments", experiment.slug, "app", "index.html"),
    );
    experiment.notes = await fs
      .readFile(path.join(experimentsDir, `${experiment.slug}.md`), "utf8")
      .catch(() => "");
    // A looping recording, made by lab/<n>-<slug>/record.mjs, stands in for the experiment on small or touch screens.
    // Its first frame is a background image rather than a poster, so desktops, where it is hidden, never fetch it.
    experiment.recording = await fs
      .copyFile(
        path.join(experimentsDir, `${experiment.slug}.mp4`),
        path.join(out, "experiments", experiment.slug, "recording.mp4"),
      )
      .then(() =>
        fs.copyFile(
          path.join(experimentsDir, `${experiment.slug}.jpg`),
          path.join(out, "experiments", experiment.slug, "recording.jpg"),
        ),
      )
      .then(
        () => true,
        () => false,
      );
  }
  // Without script, frames stay in color (they are grey until the page script wakes one).
  const experimentNoscript = "<noscript><style>.experiment-stage{filter:none}</style></noscript>";
  const experimentSection = (experiment, solo = false) => {
    const slug = esc(experiment.slug);
    const base = solo ? "" : `${slug}/`;
    const heading = solo ? "h1" : "h2";
    const title =
      !solo && experiment.notes ? `<a href="${base}">${esc(experiment.title)}</a>` : esc(experiment.title);
    const compare = experiment.compare
      ? `<button type="button" data-compare data-label="${esc(experiment.compare.label)}" data-back="${esc(experiment.compare.back)}">${esc(experiment.compare.label)}</button>`
      : "";
    const link = solo
      ? `<a class="experiment-fullscreen" href="app/">Open full screen</a>`
      : experiment.notes
        ? `<a href="${base}">Read the notes</a>`
        : "";
    const recording = experiment.recording
      ? `<figure class="experiment-recording"><video muted loop playsinline preload="none" style="background-image:url(${base}recording.jpg)" aria-label="A recording of ${esc(experiment.title)} in use"><source src="${base}recording.mp4" type="video/mp4"></video></figure>`
      : "";
    return `<section class="experiment${solo ? " experiment-solo" : ""}" id="${slug}" aria-labelledby="experiment-${slug}"><header class="experiment-head"><span class="experiment-number">${esc(experiment.number)}</span><div><${heading} id="experiment-${slug}">${title}</${heading}><p>${esc(experiment.question)}</p></div></header><div class="experiment-stage${solo ? " is-awake" : ""}" style="view-transition-name:experiment-${slug}"><iframe src="${base}app/?embed" title="${esc(experiment.title)}, an interactive experiment" loading="lazy"></iframe></div>${recording}<div class="experiment-controls" role="group" aria-label="${esc(experiment.title)}">${compare}<span class="experiment-controls-end"><button type="button" data-reset hidden>Reset</button>${link}</span></div></section>`;
  };
  const experimentsDescription =
    "Interactive experiments by Vedant Misra on how software could work if intelligence were a given.";
  await fs.writeFile(
    path.join(out, "experiments", "index.html"),
    shell({
      title: "Experiments",
      depth: 1,
      active: "experiments",
      footer: true,
      description: experimentsDescription,
      pathName: route("experiments/"),
      feedPath: route("feed.xml"),
      siteUrl,
      image: route("assets/social-card.png"),
      structuredData: [
        {
          "@type": "CollectionPage",
          url: absoluteUrl(siteUrl, route("experiments/")),
          name: "Experiments by Vedant Misra",
          description: experimentsDescription,
          creator: { "@id": personId },
          isPartOf: { "@id": websiteId },
          inLanguage: SITE_CONFIG.language,
        },
        breadcrumb(siteUrl, [
          { name: "Home", path: route() },
          { name: "Experiments", path: route("experiments/") },
        ]),
      ],
      body: `<main class="page"><div class="collection experiments-collection"><h1>Experiments</h1><div><p class="collection-note">How software could work if intelligence were a given</p></div></div>${experiments.map((experiment) => experimentSection(experiment)).join("")}</main>${experimentNoscript}`,
    }),
  );
  for (const experiment of experiments) {
    if (!experiment.notes) continue;
    const notesPath = route(`experiments/${experiment.slug}/`);
    const started = isoDate(experiment.date);
    const modified = isoDate(experiment.updated) || started;
    const notesDescription = `${experiment.question} An interactive experiment by Vedant Misra, with notes on the idea, what's assumed, and what's still open.`;
    const body = `<main class="page experiment-page">${experimentSection(experiment, true)}<div class="article-layout experiment-notes"><header class="detail-intro"><p>Notes</p>${started ? `<time datetime="${esc(started)}">${esc(formatDate(started))}</time>` : ""}</header><article class="article"><div class="prose">${renderMarkdown(experiment.notes, outputDir ? 4 : 3)}</div><a class="back" href="../">← All experiments</a></article></div></main>${experimentNoscript}`;
    const notesSchema = {
      "@type": "CreativeWork",
      "@id": `${absoluteUrl(siteUrl, notesPath)}#experiment`,
      url: absoluteUrl(siteUrl, notesPath),
      name: experiment.title,
      description: notesDescription,
      creator: { "@id": personId },
      author: { "@id": personId },
      dateCreated: started || undefined,
      dateModified: modified || undefined,
      isAccessibleForFree: true,
      inLanguage: SITE_CONFIG.language,
      isPartOf: { "@id": websiteId },
    };
    await fs.writeFile(
      path.join(out, "experiments", experiment.slug, "index.html"),
      shell({
        title: experiment.title,
        body,
        depth: 2,
        active: "experiments",
        footer: true,
        description: notesDescription,
        pathName: notesPath,
        feedPath: route("feed.xml"),
        siteUrl,
        image: route("assets/social-card.png"),
        ogType: "article",
        publishedTime: started,
        modifiedTime: modified,
        structuredData: [
          notesSchema,
          breadcrumb(siteUrl, [
            { name: "Home", path: route() },
            { name: "Experiments", path: route("experiments/") },
            { name: experiment.title, path: notesPath },
          ]),
        ],
      }),
    );
    sitemapEntries.push({ path: notesPath, lastmod: modified });
  }
  sitemapEntries.push({ path: route("experiments/"), lastmod: latestDate(experiments) });
}

export async function buildPersSite({
  rootDir,
  root,
  projects,
  posts,
  highlights,
  renderMarkdown,
  siteUrl,
  basePath = "/",
  outputDir = "",
}) {
  const normalizedBase = `/${String(basePath).replace(/^\/+|\/+$/g, "")}${basePath === "/" ? "" : "/"}`;
  const route = (suffix = "") =>
    normalizedBase === "/"
      ? `/${String(suffix).replace(/^\/+/, "")}`
      : `${normalizedBase}${String(suffix).replace(/^\/+/, "")}`;
  const out = outputDir ? path.join(root, outputDir) : root;
  const assets = path.join(out, "assets");
  const personId = `${absoluteUrl(siteUrl, route())}#vedant-misra`;
  const websiteId = `${absoluteUrl(siteUrl, route())}#website`;
  const person = {
    "@type": "Person",
    "@id": personId,
    name: "Vedant Misra",
    url: absoluteUrl(siteUrl, route("about/")),
    email: `mailto:${EMAIL}`,
    jobTitle: "Product builder",
    description: DEFAULT_DESCRIPTION,
    affiliation: { "@type": "CollegeOrUniversity", name: "IIT Madras", sameAs: "https://www.iitm.ac.in/" },
    homeLocation: { "@type": "Place", name: "Hyderabad, India" },
    knowsAbout: [
      "product design",
      "consumer software",
      "applied artificial intelligence",
      "human-computer interaction",
    ],
    sameAs: [GH_URL, LINKEDIN_URL, X_URL],
  };
  const sitemapEntries = [];
  const latestPostDate = latestDate(posts);
  const latestProjectDate = SHOW_PROJECTS ? latestDate(projects) : "";
  const latestSiteDate = [latestPostDate, latestProjectDate].filter(Boolean).sort().at(-1) || "";
  const persMarkdown = (body) => renderMarkdown(body, outputDir ? 3 : 2);

  const context = { out, siteUrl, route, personId, websiteId, sitemapEntries };
  await writeAssets({ out, assets, rootDir });
  await writeHome({ ...context, posts, person, latestSiteDate });
  await writeWriting({ ...context, posts, latestPostDate, persMarkdown });
  if (SHOW_PROJECTS) await writeProjects({ ...context, rootDir, projects, persMarkdown });
  await writeAbout({ ...context, assets, outputDir, highlights, person });
  await writeExperiments({ ...context, rootDir, renderMarkdown, outputDir });
  await writeAtomFeed({ out, posts, siteUrl, route });
  return sitemapEntries;
}
