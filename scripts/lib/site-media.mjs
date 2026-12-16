import { promises as fs } from "node:fs";
import path from "node:path";
import { collectMarkdownImages, ImagePipeline } from "./optimize-image.mjs";
import { rootDir, contentDir } from "./paths.mjs";
import { slugify } from "./identifiers.mjs";

async function prepareBooks(pipeline, books) {
  const extensions = ["webp", "jpg", "jpeg", "png"];
  for (const book of books) {
    const slug = book.slug || slugify(book.title);
    for (const kind of ["cover", "spine"]) {
      const explicit = book[kind + "File"];
      const candidates = [
        ...(explicit?.startsWith("books/") ? [explicit] : []),
        ...(kind === "cover" ? extensions.map((ext) => `books/${slug}.${ext}`) : []),
        ...extensions.map((ext) => `books/${slug}/${kind}.${ext}`),
      ];
      for (const file of new Set(candidates)) {
        try {
          await pipeline.ingest(
            `content/preview/${file}`,
            `assets/books/${slug}-${kind}${path.extname(file)}`,
            {
              maxWidth: kind === "cover" ? 440 : 280,
              quality: 80,
            },
          );
          break;
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
    }
  }
}

export async function prepareMedia(root, projects, posts, highlights) {
  const pipeline = new ImagePipeline(rootDir, root);
  const home = JSON.parse(await fs.readFile(path.join(contentDir, "preview", "home.json"), "utf8"));
  const aboutRaw = await fs.readFile(path.join(contentDir, "preview", "about.md"), "utf8");
  const aboutPageRaw = await fs.readFile(path.join(contentDir, "preview", "about-page.md"), "utf8");
  const aboutMiscRaw = await fs.readFile(path.join(contentDir, "preview", "about-misc.md"), "utf8");
  const books = JSON.parse(await fs.readFile(path.join(contentDir, "preview", "books.json"), "utf8"));

  await pipeline.ingest("content/preview/portrait.png", "assets/portrait.webp", {
    maxWidth: 640,
    quality: 80,
  });
  const imageRefs = new Set();
  for (const text of [aboutRaw, aboutPageRaw, aboutMiscRaw]) {
    for (const ref of collectMarkdownImages(text)) imageRefs.add(ref);
  }
  for (const item of highlights) {
    if (item.image) imageRefs.add(item.image.replace(/^\.?\//, ""));
  }

  const homeProjectSlugs = ["friday", "sakhi"];
  const homeProjects = homeProjectSlugs.map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean);
  const homeWritingHighlightSlug = home.writing?.highlight ?? "broke-countries-build-different";
  const homeWritingHighlight = posts.find((p) => p.slug === homeWritingHighlightSlug) ?? posts[0];
  const prepMedia = async (item, subdir) => {
    const candidates = [];
    if (item.image) candidates.push(item.image.replace(/^\.?\//, ""));
    for (const ext of ["webp", "png", "jpg", "jpeg"]) candidates.push(`images/cards/${item.slug}.${ext}`);
    const bodyImg = item.body.match(/!\[[^\]]*\]\(([^)]+)\)/);
    if (bodyImg) candidates.push(bodyImg[1].trim().replace(/^\.?\//, ""));

    for (const src of candidates) {
      try {
        await fs.access(path.join(rootDir, src));
        imageRefs.add(src);
        await pipeline.ingest(src, `assets/${subdir}/${item.slug}${path.extname(src) || ".png"}`, {
          maxWidth: 900,
          quality: 82,
        });
        break;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  };
  // The first use of an image determines its output path and size.
  for (const p of projects) {
    for (const ref of collectMarkdownImages(p.body)) imageRefs.add(ref);
    if (p.banner && !/^#/.test(p.banner.trim()) && !/^https?:\/\//i.test(p.banner.trim())) {
      imageRefs.add(p.banner.trim().replace(/^\.?\//, ""));
    }
  }
  for (const post of posts) {
    for (const ref of collectMarkdownImages(post.body)) imageRefs.add(ref);
    if (post.image) imageRefs.add(post.image.replace(/^\.?\//, ""));
  }
  for (const p of homeProjects) await prepMedia(p, "work");
  if (homeWritingHighlight) await prepMedia(homeWritingHighlight, "writing");
  for (const p of projects) if (!homeProjects.includes(p)) await prepMedia(p, "work");
  for (const post of posts) if (post !== homeWritingHighlight) await prepMedia(post, "writing");

  for (const ref of imageRefs) {
    if (!ref || ref.startsWith("http")) continue;
    try {
      await pipeline.ingest(ref, ref, { maxWidth: 1400, quality: 82 });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  await prepareBooks(pipeline, books);
  return pipeline;
}
