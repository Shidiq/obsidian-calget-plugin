import { resolve } from "node:path";

import { compile, preprocess } from "svelte/compiler";
import { defineConfig } from "vitest/config";

import svelteConfig from "./svelte.config.js";

const path = (relative) => resolve(import.meta.dirname, relative);

// The official Vite plugin for Svelte 4 is stuck on Vite 5.
const svelte = {
  name: "svelte",
  async transform(source, id) {
    if (!id.endsWith(".svelte")) {
      return;
    }
    const { code } = await preprocess(source, svelteConfig.preprocess, {
      filename: id,
    });
    const { js } = compile(code, { filename: id, css: "injected" });
    return { code: js.code, map: js.map };
  },
};

export default defineConfig({
  plugins: [svelte],
  resolve: {
    conditions: ["browser"],
    alias: {
      obsidian: path("src/testUtils/obsidian.ts"),
      src: path("src"),
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "scripts/**/*.test.js"],
    setupFiles: ["src/testUtils/setup.ts"],
    // Inlined so that the "obsidian" alias applies inside it too.
    server: { deps: { inline: ["obsidian-daily-notes-interface"] } },
  },
});
