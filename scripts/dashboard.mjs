// run: npm run dashboard   then open http://localhost:4321
import { promises as fs } from "node:fs";
import path from "node:path";
import http from "node:http";
import { exec } from "node:child_process";
import { slugify, lookupBook, fetchCoverBuffer, dominantColor } from "./lib/book-lookup.mjs";
import { rootDir, contentDir, cardsDir } from "./lib/paths.mjs";
import { parseFrontmatter } from "./lib/content.mjs";
import { importSubstack } from "./lib/substack.mjs";

const PAGE = await fs.readFile(new URL("./dashboard.html", import.meta.url), "utf8");
const dirs = { project: path.join(contentDir, "projects"), blog: path.join(contentDir, "blog") };
const booksJsonPath = path.join(contentDir, "preview", "books.json");
const booksDir = path.join(contentDir, "preview", "books");
const PORT = Number(process.env.PORT) || 4321;

const EXT_BY_MIME = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/webp": "webp" };

async function listType(type) {
  const dir = dirs[type];
  let names = [];
  try {
    names = (await fs.readdir(dir)).filter((n) => n.endsWith(".md"));
  } catch {}
  const items = [];
  for (const name of names) {
    const raw = await fs.readFile(path.join(dir, name), "utf8");
    const { attrs, body } = parseFrontmatter(raw, { strict: false });
    const slug = attrs.slug || name.replace(/\.md$/, "");
    let image = null;
    for (const ext of ["png", "jpg", "jpeg", "webp"]) {
      try {
        await fs.access(path.join(cardsDir, `${slug}.${ext}`));
        image = `/card-image/${slug}.${ext}`;
        break;
      } catch {}
    }
    if (!image && attrs.image) image = "/" + attrs.image.replace(/^\.?\//, "");
    if (!image) {
      const m = body.match(/!\[[^\]]*\]\(([^)]+)\)/);
      if (m) image = "/" + m[1].trim().replace(/^\.?\//, "");
    }
    items.push({
      file: name,
      slug,
      title: attrs.title || slug,
      summary: attrs.summary || "",
      date: attrs.date || "",
      image,
    });
  }
  return items.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

async function readBooks() {
  try {
    return JSON.parse(await fs.readFile(booksJsonPath, "utf8"));
  } catch {
    return [];
  }
}
async function writeBooks(books) {
  await fs.writeFile(booksJsonPath, JSON.stringify(books, null, 2) + "\n");
}
function listBooks(books) {
  return books.map((b) => ({
    slug: b.slug,
    title: b.title,
    author: b.author || "",
    pages: b.pages || null,
    color: b.color || "#33384a",
    shelf: b.shelf || "",
    image: b.coverFile ? `/content/preview/${b.coverFile}` : null,
  }));
}

function buildFrontmatter(type, f) {
  const lines = [];
  const add = (k, v) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") lines.push(`${k}: ${v}`);
  };
  add("title", f.title);
  add("slug", f.slug);
  if (type === "blog") {
    add("date", f.date);
    add("read_time", f.read_time);
    add("summary", f.summary);
  } else {
    add("summary", f.summary);
    add("date", f.date);
    add("stack", f.stack);
    add("repo", f.repo);
    add("demo", f.demo);
    if (f.featured) lines.push("featured: true");
    add("order", f.order);
  }
  return `---\n${lines.join("\n")}\n---\n`;
}

function runBuild() {
  return new Promise((resolve) => {
    // site/ is the deployed build output (see vercel.json), so that's all we need to rebuild here
    exec("node scripts/build.mjs site", { cwd: rootDir }, (err, stdout, stderr) => {
      resolve({ ok: !err, log: (stdout || "") + (stderr || "") });
    });
  });
}

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type });
  if (typeof body === "string" || Buffer.isBuffer(body)) res.end(body);
  else res.end(JSON.stringify(body));
}

function readBody(req, limit = 30 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("payload too large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (req.method === "GET" && url.pathname === "/") return send(res, 200, PAGE, "text/html; charset=utf-8");

    if (req.method === "GET" && url.pathname === "/api/list") {
      return send(res, 200, {
        project: await listType("project"),
        blog: await listType("blog"),
        book: listBooks(await readBooks()),
      });
    }

    if (req.method === "GET" && url.pathname === "/api/book") {
      const slug = url.searchParams.get("slug");
      const book = (await readBooks()).find((b) => b.slug === slug);
      if (!book) return send(res, 404, { error: "not found" });
      return send(res, 200, { book });
    }

    if (req.method === "POST" && url.pathname === "/api/book-lookup") {
      const { title, author } = JSON.parse((await readBody(req)).toString("utf8"));
      if (!title) return send(res, 400, { error: "enter a book title" });
      console.log(`  looking up "${title}"…`);
      const meta = await lookupBook(title, author || "");
      if (!meta) return send(res, 404, { error: "no match on open library — try adding the author" });
      let coverDataUrl = null,
        color = null;
      const cover = await fetchCoverBuffer(meta).catch(() => null);
      if (cover) {
        coverDataUrl = `data:image/jpeg;base64,${cover.buffer.toString("base64")}`;
        color = dominantColor(cover.buffer);
      }
      console.log(`  ✓ "${meta.title}" — cover=${cover ? "ok" : "none"} pages=${meta.pages || "?"}`);
      return send(res, 200, {
        fields: {
          title: meta.title,
          author: meta.author,
          pages: meta.pages,
          isbn: meta.isbn,
          color: color || "#33384a",
        },
        coverDataUrl,
      });
    }

    if (req.method === "POST" && url.pathname === "/api/book-save") {
      const data = JSON.parse((await readBody(req)).toString("utf8"));
      const f = data.fields || {};
      if (!f.title) return send(res, 400, { error: "title is required" });
      const slug = slugify(f.slug || f.title);
      const dir = path.join(booksDir, slug);

      let color = (f.color || "").trim();
      let coverFile = data.existingCoverFile || null;
      if (data.coverDataUrl) {
        const m = data.coverDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!m) return send(res, 400, { error: "bad cover data" });
        const buf = Buffer.from(m[2], "base64");
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, "cover.jpg"), buf);
        coverFile = `books/${slug}/cover.jpg`;
        if (!color) color = dominantColor(buf) || "#33384a";
      }
      if (!color) color = "#33384a";

      const books = await readBooks();
      const entry = {
        title: f.title.trim(),
        author: (f.author || "").trim(),
        shelf: (f.shelf || "").trim(),
        color,
        slug,
        isbn: (f.isbn || "").trim() || null,
        pages: f.pages ? parseInt(String(f.pages).replace(/\D/g, ""), 10) || null : null,
        coverFile,
        spineFile: null,
        spineSource: null,
      };
      const idx = books.findIndex((b) => b.slug === slug);
      if (idx >= 0) books[idx] = { ...books[idx], ...entry };
      else books.push(entry);
      await writeBooks(books);
      console.log(`  saved book ${slug} — rebuilding…`);
      const build = await runBuild();
      console.log(build.ok ? `  ✓ rebuilt` : `  ✗ build error:\n${build.log}`);
      return send(res, 200, { ok: true, slug, coverFile, color, build });
    }

    if (req.method === "POST" && url.pathname === "/api/book-delete") {
      const { slug } = JSON.parse((await readBody(req)).toString("utf8"));
      if (!slug) return send(res, 400, { error: "bad request" });
      const books = (await readBooks()).filter((b) => b.slug !== slug);
      await writeBooks(books);
      await fs.rm(path.join(booksDir, slug), { recursive: true, force: true });
      const build = await runBuild();
      return send(res, 200, { ok: true, build });
    }

    if (req.method === "GET" && url.pathname === "/api/item") {
      const type = url.searchParams.get("type");
      const slug = url.searchParams.get("slug");
      if (!dirs[type] || !slug) return send(res, 400, { error: "bad request" });
      const file = path.join(dirs[type], `${slug}.md`);
      const raw = await fs.readFile(file, "utf8").catch(() => null);
      if (raw == null) return send(res, 404, { error: "not found" });
      const { attrs, body } = parseFrontmatter(raw, { strict: false });
      return send(res, 200, { attrs, body });
    }

    if (req.method === "GET" && url.pathname.startsWith("/card-image/")) {
      const name = decodeURIComponent(url.pathname.slice("/card-image/".length));
      const data = await fs.readFile(path.join(cardsDir, name)).catch(() => null);
      if (!data) return send(res, 404, "not found", "text/plain");
      const ext = path.extname(name).slice(1);
      return send(res, 200, data, `image/${ext === "jpg" ? "jpeg" : ext}`);
    }

    if (req.method === "POST" && url.pathname === "/api/import") {
      const { url: articleUrl } = JSON.parse((await readBody(req)).toString("utf8"));
      if (!articleUrl) return send(res, 400, { error: "paste a substack article url" });
      console.log(`  importing ${articleUrl} …`);
      const result = await importSubstack(articleUrl);
      console.log(`  ✓ imported "${result.fields.title}"`);
      return send(res, 200, result);
    }

    if (req.method === "POST" && url.pathname === "/api/save") {
      const data = JSON.parse((await readBody(req)).toString("utf8"));
      const type = data.type;
      if (!dirs[type]) return send(res, 400, { error: "type must be project or blog" });
      const f = data.fields || {};
      if (!f.title) return send(res, 400, { error: "title is required" });
      const slug = slugify(f.slug || f.title);
      f.slug = slug;

      // image (data URL) → images/cards/<slug>.<ext>
      if (data.imageDataUrl) {
        const m = data.imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!m) return send(res, 400, { error: "bad image data" });
        const ext = EXT_BY_MIME[m[1].toLowerCase()];
        if (!ext) return send(res, 400, { error: "image must be png, jpg, or webp" });
        await fs.mkdir(cardsDir, { recursive: true });
        // remove any existing card image with a different extension for this slug
        for (const e of ["png", "jpg", "jpeg", "webp"]) {
          if (e !== ext) await fs.rm(path.join(cardsDir, `${slug}.${e}`), { force: true });
        }
        await fs.writeFile(path.join(cardsDir, `${slug}.${ext}`), Buffer.from(m[2], "base64"));
      }

      let body = (data.body || "").trim();
      // in-post hero image → images/posts/<slug>/0.<ext> (updates first ![](...) in body)
      if (data.bodyImageDataUrl) {
        const m = data.bodyImageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!m) return send(res, 400, { error: "bad in-post image data" });
        const ext = EXT_BY_MIME[m[1].toLowerCase()];
        if (!ext) return send(res, 400, { error: "in-post image must be png, jpg, or webp" });
        const postDir = path.join(rootDir, "images", "posts", slug);
        await fs.mkdir(postDir, { recursive: true });
        for (const e of ["png", "jpg", "jpeg", "webp", "gif"]) {
          await fs.rm(path.join(postDir, `0.${e}`), { force: true });
        }
        await fs.writeFile(path.join(postDir, `0.${ext}`), Buffer.from(m[2], "base64"));
        const imgPath = `images/posts/${slug}/0.${ext}`;
        body = /!\[[^\]]*\]\([^)]+\)/.test(body)
          ? body.replace(/!\[[^\]]*\]\([^)]+\)/, `![](${imgPath})`)
          : `![](${imgPath})\n\n${body}`;
      }

      const md = `${buildFrontmatter(type, f)}\n${body}\n`;
      await fs.writeFile(path.join(dirs[type], `${slug}.md`), md, "utf8");
      console.log(`  saved ${type}/${slug}.md — rebuilding…`);

      const build = await runBuild();
      console.log(build.ok ? `  ✓ rebuilt` : `  ✗ build error:\n${build.log}`);
      return send(res, 200, { ok: true, slug, body, build });
    }

    if (req.method === "POST" && url.pathname === "/api/delete") {
      const { type, slug } = JSON.parse((await readBody(req)).toString("utf8"));
      if (!dirs[type] || !slug) return send(res, 400, { error: "bad request" });
      await fs.rm(path.join(dirs[type], `${slug}.md`), { force: true });
      for (const e of ["png", "jpg", "jpeg", "webp"])
        await fs.rm(path.join(cardsDir, `${slug}.${e}`), { force: true });
      const build = await runBuild();
      return send(res, 200, { ok: true, build });
    }

    // static file fallback (serves the generated site, e.g. /site/index.html)
    if (req.method === "GET") {
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const target = path.join(rootDir, rel);
      if (target.startsWith(rootDir)) {
        let file = target;
        try {
          if ((await fs.stat(file)).isDirectory()) file = path.join(file, "index.html");
          const data = await fs.readFile(file);
          return send(
            res,
            200,
            data,
            CONTENT_TYPE[path.extname(file).toLowerCase()] || "application/octet-stream",
          );
        } catch {}
      }
    }

    send(res, 404, { error: "not found" });
  } catch (err) {
    send(res, 500, { error: String((err && err.message) || err) });
  }
});

const CONTENT_TYPE = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".ico": "image/x-icon",
};

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `\n  dashboard running → http://localhost:${PORT}\n  (writes to content/ and images/cards/, then rebuilds)\n`,
  );
});
