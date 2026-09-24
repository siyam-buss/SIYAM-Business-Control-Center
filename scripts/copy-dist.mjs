import fs from "node:fs";
import path from "node:path";

const src = path.resolve("artifacts/siyam-control-center/dist");
const dest = path.resolve("dist");

if (fs.existsSync(src)) {
  fs.cpSync(src, dest, { recursive: true });
  console.log(`[build] Successfully copied ${src} -> ${dest}`);
} else {
  console.warn(`[build] Warning: ${src} not found`);
}
