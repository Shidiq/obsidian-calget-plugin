// Phase 0 probe. Throwaway: removed once the access path is proven.
const { Notice, Plugin } = require("obsidian");

const RESULT_FILE = "calget-spike-result.json";

function runCli() {
  const { execFile } = require("child_process");
  const { homedir } = require("os");
  const { join } = require("path");
  const helper = join(
    homedir(),
    "Library/Application Support/obsidian-calget/calget-helper"
  );
  return new Promise((resolve) => {
    // Long timeout: the first run waits for the macOS permission dialog.
    execFile(helper, [], { timeout: 120000 }, (error, stdout, stderr) => {
      resolve({
        exitCode: error ? error.code ?? null : 0,
        signal: error?.signal ?? null,
        stdout,
        stderr,
      });
    });
  });
}

module.exports = class CalGetSpike extends Plugin {
  onload() {
    this.addCommand({
      id: "test-calendar-access",
      name: "Uji akses Calendar (opsi A)",
      callback: async () => {
        new Notice("CalGet: menguji akses Calendar…");
        const result = {
          option: "A",
          at: new Date().toISOString(),
          obsidianPid: process.ppid,
          ...(await runCli()),
        };
        await this.app.vault.adapter.write(
          RESULT_FILE,
          JSON.stringify(result, null, 2)
        );
        new Notice(`CalGet opsi A\n${result.stdout || result.stderr || "tanpa output"}`, 0);
      },
    });
  }
};
