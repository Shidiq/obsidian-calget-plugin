import { builtinModules } from "node:module";

import esbuild from "esbuild";
import sveltePlugin from "esbuild-svelte";

import svelteConfig from "./svelte.config.js";

await esbuild.build({
  entryPoints: ["src/main.ts"],
  outfile: "main.js",
  bundle: true,
  format: "cjs",
  target: "es2022",
  external: ["obsidian", "electron", ...builtinModules],
  logLevel: "info",
  plugins: [
    sveltePlugin({
      preprocess: svelteConfig.preprocess,
      compilerOptions: { css: "injected" },
    }),
  ],
});
