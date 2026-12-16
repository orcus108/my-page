import { promises as fs } from "node:fs";
import path from "node:path";
import { lightboxStyles, lightboxScriptBody } from "../lightbox.mjs";
import { copyFonts, fontFaceCss } from "../lib/fonts.mjs";
import { contentHash, minifyCss, minifyJs } from "../lib/minify.mjs";

// Preserve previously published asset URLs even though current pages use pers.css and pers.js.
const source = (name) => fs.readFile(new URL(name, import.meta.url), "utf8");
export async function writeSiteBundles(root) {
  const assetsDir = path.join(root, "assets");
  await fs.mkdir(assetsDir, { recursive: true });
  await copyFonts(assetsDir);

  const css = minifyCss(fontFaceCss() + (await source("site.css")) + lightboxStyles);
  const js = minifyJs(
    [
      await source("theme.js"),
      await source("menu.js"),
      lightboxScriptBody,
      await source("smoothScroll.js"),
    ].join("\n"),
  );
  const cssName = `site.${contentHash(css)}.css`;
  const jsName = `site.${contentHash(js)}.js`;

  await fs.writeFile(path.join(assetsDir, cssName), css);
  await fs.writeFile(path.join(assetsDir, jsName), js);
}
