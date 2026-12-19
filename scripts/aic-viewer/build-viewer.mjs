#!/usr/bin/env node
// 从完整构建产物（dist）裁剪出只读嵌入查看器：仅保留 ?embed=blueprint&view=blueprint 实际需要的文件。
// 用法：node scripts/aic-viewer/build-viewer.mjs [--dist dist] [--out .temp/aic-viewer] [--icon-size 64]
// 产物供 endfield-aic-planner skill 离线查看布局；不含 3D 俯视贴图、音效、帮助、更新日志、示例蓝图与 Service Worker。
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};
const dist = resolve(option("--dist", "dist"));
const out = resolve(option("--out", ".temp/aic-viewer"));
const iconSize = Number(option("--icon-size", "64"));

// 根目录保留项；其余目录（3d-top-view、device-audio、help、changelog、blueprints 等）不复制。
const ROOT_FILES = ["index.html", "version.js", "taptap-compat.js", "manifest.webmanifest", "pwa-icon.svg", "pwa-icon-192.webp"];
const COPY_DIRS = ["blueprint-view", "textures"];
// 仅工作台功能使用的 worker；嵌入只读查看不会请求。
const SKIPPED_ASSET_PREFIXES = ["blueprint-planner-worker-", "blueprint-export-worker-", "webdav-worker-"];
const SKIPPED_TEXTURE_DIRS = new Set(["ground-v1"]);

if (!existsSync(join(dist, "index.html"))) {
  console.error(`No build found at ${dist}; run the project build first.`);
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const file of ROOT_FILES) {
  if (existsSync(join(dist, file))) cpSync(join(dist, file), join(out, file));
}
// 离线查看器不加载站点统计脚本：移除 index.html 中载入 cloudflareinsights beacon 的 <script>。
const indexPath = join(out, "index.html");
const indexHtml = readFileSync(indexPath, "utf8");
const strippedIndexHtml = indexHtml.replace(/<script>(?:(?!<\/script>)[\s\S])*cloudflareinsights(?:(?!<\/script>)[\s\S])*<\/script>/u, "");
if (strippedIndexHtml === indexHtml) console.warn("analytics script not found in index.html; nothing removed");
writeFileSync(indexPath, strippedIndexHtml);
cpSync(join(dist, "assets"), join(out, "assets"), {
  recursive: true,
  filter: (source) => !SKIPPED_ASSET_PREFIXES.some((prefix) => source.split(/[\\/]/).pop().startsWith(prefix)),
});
for (const dir of COPY_DIRS) {
  cpSync(join(dist, dir), join(out, dir), {
    recursive: true,
    filter: (source) => !(dir === "textures" && SKIPPED_TEXTURE_DIRS.has(relative(join(dist, dir), source).split(/[\\/]/)[0])),
  });
}

// 物品图标在画布上约 14px × 缩放显示，缩小到 iconSize 不影响观感，体积降为约十分之一。
mkdirSync(join(out, "item-icons"), { recursive: true });
for (const name of readdirSync(join(dist, "item-icons"))) {
  const source = join(dist, "item-icons", name);
  const target = join(out, "item-icons", name);
  if (name.endsWith(".webp")) {
    await sharp(source).resize(iconSize, iconSize, { fit: "inside" }).webp({ quality: 85 }).toFile(target);
  } else {
    cpSync(source, target);
  }
}

let files = 0;
let bytes = 0;
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else { files += 1; bytes += stat.size; }
  }
};
walk(out);
writeFileSync(join(out, "aic-viewer.json"), `${JSON.stringify({ source: "IndustrialPlanner aic-skill viewer", files, bytes }, null, 1)}\n`);
console.log(`viewer written to ${out}: ${files} files, ${(bytes / 1024 / 1024).toFixed(1)} MiB`);
