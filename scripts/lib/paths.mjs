import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, "../..");
export const contentDir = path.join(rootDir, "content");
export const projectsDir = path.join(contentDir, "projects");
export const blogDir = path.join(contentDir, "blog");
export const cardsDir = path.join(rootDir, "images", "cards");
