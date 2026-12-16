export function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function youtubeVideoId(input) {
  const s = String(input || "").trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = s.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function youtubeEmbedHtml(urlOrId) {
  const id = youtubeVideoId(urlOrId);
  if (!id) return "";
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  return `<div class="video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(id)}" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe></div><p class="video-embed-link"><a href="${escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer">watch on youtube</a></p>`;
}

function normalizeImageSrc(src) {
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) {
    return src;
  }
  if (src.startsWith("./")) {
    return `/${src.slice(2)}`;
  }
  if (src.startsWith("images/")) {
    return `/${src}`;
  }
  return src;
}

function externalLinkAttrs(href) {
  if (/^https?:\/\//i.test(String(href).trim())) {
    return ' target="_blank" rel="noopener noreferrer"';
  }
  return "";
}

function inlineMarkdown(text) {
  const tokens = [];
  const stash = (html) => {
    const id = tokens.length;
    tokens.push(html);
    return `\u0000${id}\u0000`;
  };

  const tokenized = String(text)
    .replace(/`([^`]+)`/g, (_m, code) => stash(`<code>${escapeHtml(code)}</code>`))
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, src) => {
      const normalizedSrc = normalizeImageSrc(src);
      return stash(
        `<img class="md-image" src="${escapeHtml(normalizedSrc)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />`,
      );
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
      return stash(`<a href="${escapeHtml(href)}"${externalLinkAttrs(href)}>${inlineMarkdown(label)}</a>`);
    });

  return escapeHtml(tokenized)
    .replace(/&lt;br\s*\/?&gt;/gi, "<br />")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/_([^_]+)_/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_m, id) => tokens[Number(id)] ?? "");
}

export function markdownToHtml(markdown) {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let paragraph = [];
  let list = [];
  let orderedList = [];
  let tableLines = [];
  let blockquote = [];
  let mockupLines = [];
  let inMockups = false;
  let inYoutube = false;
  let youtubeUrl = "";

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(" ").trim();
    if (text) out.push(`<p>${inlineMarkdown(text)}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (!list.length) return;
    out.push(`<ul>${list.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ul>`);
    list = [];
  };

  const flushOrderedList = () => {
    if (!orderedList.length) return;
    out.push(`<ol>${orderedList.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ol>`);
    orderedList = [];
  };

  const flushBlockquote = () => {
    if (!blockquote.length) return;
    out.push(`<blockquote>${blockquote.map((l) => `<p>${inlineMarkdown(l)}</p>`).join("")}</blockquote>`);
    blockquote = [];
  };

  const flushMockups = () => {
    if (!mockupLines.length) return;
    const imgs = mockupLines
      .map((line) => {
        const m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (!m) return "";
        const normalizedSrc = normalizeImageSrc(m[2]);
        return `<img class="md-image" src="${escapeHtml(normalizedSrc)}" alt="${escapeHtml(m[1])}" loading="lazy" decoding="async" />`;
      })
      .filter(Boolean)
      .join("");
    if (imgs) out.push(`<div class="mockup-grid">${imgs}</div>`);
    mockupLines = [];
    inMockups = false;
  };

  const flushYoutube = () => {
    if (!youtubeUrl) {
      inYoutube = false;
      return;
    }
    const embed = youtubeEmbedHtml(youtubeUrl);
    if (embed) out.push(embed);
    youtubeUrl = "";
    inYoutube = false;
  };

  const flushTable = () => {
    if (!tableLines.length) return;
    const [headerLine, , ...bodyLines] = tableLines;
    const headers = headerLine
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    const headerHtml = headers.map((h) => `<th>${inlineMarkdown(h)}</th>`).join("");
    const rowsHtml = bodyLines
      .filter((l) => l.trim())
      .map((l) => {
        const cells = l
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean);
        return `<tr>${cells.map((c) => `<td>${inlineMarkdown(c)}</td>`).join("")}</tr>`;
      })
      .join("");
    out.push(
      `<div class="md-table-wrap"><table class="md-table"><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></div>`,
    );
    tableLines = [];
  };

  for (const lineRaw of lines) {
    const line = lineRaw.trim();

    if (inYoutube) {
      if (line === ":::") {
        flushYoutube();
        continue;
      }
      if (line) youtubeUrl = line;
      continue;
    }

    if (inMockups) {
      if (line === ":::") {
        flushMockups();
        continue;
      }
      if (line) mockupLines.push(line);
      continue;
    }

    if (line === "::: youtube") {
      flushParagraph();
      flushList();
      flushOrderedList();
      flushBlockquote();
      flushTable();
      inYoutube = true;
      youtubeUrl = "";
      continue;
    }

    if (line === "::: mockups") {
      flushParagraph();
      flushList();
      flushOrderedList();
      flushBlockquote();
      flushTable();
      inMockups = true;
      mockupLines = [];
      continue;
    }

    // Table row detection
    if (line.startsWith("|") && line.endsWith("|")) {
      flushParagraph();
      flushList();
      flushOrderedList();
      flushBlockquote();
      tableLines.push(line);
      continue;
    } else if (tableLines.length) {
      flushTable();
    }

    if (!line) {
      flushParagraph();
      flushList();
      flushOrderedList();
      flushBlockquote();
      continue;
    }

    if (line.startsWith("> ")) {
      flushParagraph();
      flushList();
      flushOrderedList();
      blockquote.push(line.slice(2).trim());
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flushParagraph();
      flushList();
      flushOrderedList();
      out.push(`<hr class="md-hr" />`);
      continue;
    }

    if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      flushOrderedList();
      out.push(`<h3>${inlineMarkdown(line.slice(4).trim())}</h3>`);
      continue;
    }

    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      flushOrderedList();
      out.push(`<h2>${inlineMarkdown(line.slice(3).trim())}</h2>`);
      continue;
    }

    if (line.startsWith("# ")) {
      flushParagraph();
      flushList();
      flushOrderedList();
      out.push(`<h1>${inlineMarkdown(line.slice(2).trim())}</h1>`);
      continue;
    }

    if (line.startsWith("- ")) {
      flushParagraph();
      flushOrderedList();
      list.push(line.slice(2).trim());
      continue;
    }

    if (/^\d+\.\s/.test(line)) {
      flushParagraph();
      flushList();
      orderedList.push(line.replace(/^\d+\.\s/, "").trim());
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  flushList();
  flushOrderedList();
  flushBlockquote();
  flushTable();
  flushMockups();
  flushYoutube();
  return out.join("\n        ");
}
