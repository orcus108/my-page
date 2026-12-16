import { promises as fs } from "node:fs";

export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

export async function writeFile(filePath, content) {
  await fs.writeFile(filePath, content, "utf8");
}

export function vercelAnalyticsScript() {
  return `
    <script defer src="/_vercel/insights/script.js"></script>
  `;
}
