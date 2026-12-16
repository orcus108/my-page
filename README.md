# Personal Site (Markdown-driven)

## Add a new project
1. Create a file in `content/projects/` named `<slug>.md`.
2. Use this format:

```md
---
title: Project Title
slug: project-slug
summary: One-line summary
date: 2026-02-12
stack: Tech 1, Tech 2
status: In progress
---
Write the project overview here.
```

## Add a new blog post
1. Create a file in `content/blog/` named `<slug>.md`.
2. Use this format:

```md
---
title: Post Title
slug: post-slug
date: 2026-02-12
read_time: 4 min read
summary: One-line summary
---
Write your post here.
```

## Build and test

Run `npm ci` to install dependencies. Vercel runs `npm run build` and serves `site/`.
The build renders into a temporary directory before replacing the previous output.
Edit source files directly, since rebuilding replaces generated files.

| Command | Purpose |
| --- | --- |
| `npm test` | Test content parsing and render the production site in a temporary directory |
| `npm run build` | Generate the production site in `site/` |
| `npm run dashboard` | Edit content locally at http://localhost:4321 |
| `npm run audit:seo` | Check metadata in the existing production output |
| `npm run build:preview` | Generate the alternate design in `preview-b/` |
| `npm run build:legacy` | Regenerate the older root pages, including `blog/`, `projects/`, `about/` and `logs/` |

## Source layout

- `scripts/build.mjs` selects the build target. The production pipeline lives in `scripts/site.mjs`.
- `scripts/pers.mjs` renders production pages and the Atom feed. Browser CSS and JavaScript live in `scripts/assets/`.
- `scripts/lib/` contains the content loader, Markdown renderer, image processing and sitemap helpers.
- `scripts/compat/` preserves older published asset URLs. The current pages use `pers.css` and `pers.js`.
- `scripts/dashboard.mjs` serves the local editor in `scripts/dashboard.html`.
- `legacy-site/` is a separate static rollback snapshot.
