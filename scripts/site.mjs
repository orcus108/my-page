import { promises as fs } from "node:fs";
import path from "node:path";
import { resolveSiteUrl } from "./lib/site-config.mjs";
import { buildPersSite } from "./pers.mjs";
import { rootDir, contentDir, projectsDir, blogDir } from "./lib/paths.mjs";
import { loadCollection } from "./lib/content.mjs";
import { markdownToHtml } from "./lib/markdown.mjs";
import { normalCapitalizationHtml } from "./lib/site-text.mjs";
import { writeFavicon, writeRobots, writeIndexNowKey, writeSitemap } from "./lib/discovery.mjs";
import { writeSiteBundles } from "./compat/bundles.mjs";
import { prepareMedia } from "./lib/site-media.mjs";

export async function renderSite(root) {
  const [projects, posts, highlights] = await Promise.all([
    loadCollection(projectsDir, "project", { render: false }),
    loadCollection(blogDir, "blog", { render: false }),
    fs.readFile(path.join(contentDir, "preview", "highlights.json"), "utf8").then(JSON.parse),
  ]);

  await writeSiteBundles(root);
  await writeFavicon(root);
  const pipeline = await prepareMedia(root, projects, posts, highlights);
  const renderMarkdown = (body, depth = 2) =>
    normalCapitalizationHtml(pipeline.rewriteHtml(markdownToHtml(body), depth));

  const entries = await buildPersSite({
    rootDir,
    root,
    projects,
    posts,
    highlights,
    renderMarkdown,
    siteUrl: resolveSiteUrl(),
  });
  await writeSitemap(root, entries);
  await writeRobots(root);
  await writeIndexNowKey(root);
  return entries;
}

// Render separately so a failed build leaves the last successful preview available.
export async function buildSite() {
  const target = path.join(rootDir, "site");
  const staging = await fs.mkdtemp(path.join(rootDir, ".site-build-"));
  let backupPending = false;
  try {
    const output = path.join(staging, "output");
    const entries = await renderSite(output);
    const previous = path.join(staging, "previous");
    try {
      await fs.rename(target, previous);
      backupPending = true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    try {
      await fs.rename(output, target);
    } catch (error) {
      if (backupPending) await fs.rename(previous, target);
      backupPending = false;
      throw error;
    }
    backupPending = false;
    console.log(`Built site/ (${entries.length} sitemap entries).`);
  } finally {
    // Keep the backup if restoring it failed.
    if (!backupPending) await fs.rm(staging, { recursive: true, force: true });
  }
}
