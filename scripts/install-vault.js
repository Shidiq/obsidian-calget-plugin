// Copies the built plugin into a vault: npm run install:vault -- <path>
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";

const FILES = ["main.js", "manifest.json", "styles.css"];
const root = resolve(import.meta.dirname, "..");

function fail(message) {
  console.error(message);
  process.exit(1);
}

const [path, ...rest] = process.argv.slice(2);
if (!path || rest.length) {
  fail('Pemakaian: npm run install:vault -- "/path/ke/vault"');
}
const vault = resolve(path);
if (!existsSync(join(vault, ".obsidian"))) {
  fail(`Bukan vault Obsidian (tidak ada folder .obsidian): ${vault}`);
}
const missing = FILES.filter((file) => !existsSync(join(root, file)));
if (missing.length) {
  fail(`Belum di-build, file tidak ada: ${missing.join(", ")}`);
}

const { id } = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const target = join(vault, ".obsidian", "plugins", id);
mkdirSync(target, { recursive: true });
// Only these files: data.json holds the user's settings.
for (const file of FILES) {
  copyFileSync(join(root, file), join(target, file));
}
console.log(`Terpasang di ${target}`);
