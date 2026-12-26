import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";

import { afterEach, beforeEach, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");
const isBuilt = existsSync(join(root, "main.js"));
let vault;

const install = (...args) =>
  spawnSync(process.execPath, [join(root, "scripts/install-vault.js"), ...args], {
    encoding: "utf8",
  });

beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), "calget vault "));
});

afterEach(() => {
  rmSync(vault, { recursive: true });
});

it.skipIf(!isBuilt)("copies the plugin and keeps data.json", () => {
  const plugin = join(vault, ".obsidian/plugins/calget-calendar");
  mkdirSync(plugin, { recursive: true });
  writeFileSync(join(plugin, "data.json"), "setelan saya");
  writeFileSync(join(plugin, "main.js"), "versi lama");

  expect(install(vault)).toMatchObject({ status: 0 });
  expect(readdirSync(plugin).sort()).toEqual([
    "data.json",
    "main.js",
    "manifest.json",
    "styles.css",
  ]);
  expect(readFileSync(join(plugin, "data.json"), "utf8")).toBe("setelan saya");
  expect(readFileSync(join(plugin, "main.js"))).toEqual(
    readFileSync(join(root, "main.js"))
  );
});

it("refuses a folder that is not a vault, and touches nothing", () => {
  const { status, stderr } = install(vault);
  expect(status).toBe(1);
  expect(stderr).toContain("Bukan vault Obsidian");
  expect(readdirSync(vault)).toEqual([]);
});

it("explains itself without a path", () => {
  expect(install()).toMatchObject({ status: 1 });
});
