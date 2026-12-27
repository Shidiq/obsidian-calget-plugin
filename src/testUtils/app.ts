import { type App, TFile, TFolder } from "obsidian";
import { vi } from "vitest";

type Callback = (...args: unknown[]) => unknown;

function createEvents() {
  const handlers = new Map<string, Set<Callback>>();
  return {
    on(name: string, cb: Callback) {
      const set = handlers.get(name) ?? new Set();
      handlers.set(name, set.add(cb));
      return { off: () => set.delete(cb) };
    },
    trigger: vi.fn((name: string, ...args: unknown[]) => {
      handlers.get(name)?.forEach((cb) => cb(...args));
    }),
  };
}

export function createFile(basename: string): TFile {
  // The typings declare no public constructor.
  const file = new (TFile as unknown as new () => TFile)();
  file.basename = basename;
  file.name = `${basename}.md`;
  file.path = file.name;
  return file;
}

/** An app whose vault root doubles as the daily notes folder. */
export function createApp(): App {
  const root = new (TFolder as unknown as new () => TFolder)();
  const leaf = { openFile: vi.fn(async () => {}) };
  return {
    vault: {
      ...createEvents(),
      getAbstractFileByPath: (path: string) =>
        path === "/"
          ? root
          : (root.children.find((file) => file.path === path) ?? null),
      cachedRead: vi.fn(async () => ""),
      offref: (ref: { off: () => void }) => ref.off(),
      process: vi.fn(),
      create: vi.fn(async (path: string) => {
        const file = createFile(path.replace(/\.md$/, ""));
        root.children.push(file);
        return file;
      }),
      getRoot: () => root,
    },
    workspace: {
      ...createEvents(),
      layoutReady: true,
      onLayoutReady: (cb: () => void) => cb(),
      iterateAllLeaves: vi.fn(),
      getActiveFile: vi.fn(() => null),
      getLeaf: vi.fn(() => leaf),
    },
    metadataCache: {
      ...createEvents(),
      getFileCache: () => null,
      getFirstLinkpathDest: vi.fn(() => null),
      fileToLinktext: vi.fn((file: TFile) => file.basename),
    },
    fileManager: { getNewFileParent: () => ({ path: "Proyek" }) },
    foldManager: { save: vi.fn(), load: vi.fn() },
    internalPlugins: {
      plugins: { "daily-notes": { enabled: true } },
      getPluginById: () => ({ instance: { options: {} } }),
    },
    plugins: { getPlugin: () => null },
  } as unknown as App;
}
