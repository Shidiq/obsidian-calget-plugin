// Stand-in for the `obsidian` module, which ships types only.
import { vi } from "vitest";

class Component {
  private cleanups: (() => void)[] = [];
  register(cleanup: () => void) {
    this.cleanups.push(cleanup);
  }
  registerEvent(ref: { off: () => void }) {
    this.register(() => ref.off());
  }
  unload() {
    this.cleanups.splice(0).forEach((cleanup) => cleanup());
  }
}

export class ItemView extends Component {
  app = window.app;
  contentEl = document.createElement("div");
  constructor(public leaf: unknown) {
    super();
  }
}

export class Modal {
  contentEl = document.createElement("div");
  open = vi.fn();
  close = vi.fn();
  constructor(public app: unknown) {}
}

export class TAbstractFile {
  path = "";
  name = "";
}
export class TFile extends TAbstractFile {
  basename = "";
  extension = "md";
}
export class TFolder extends TAbstractFile {
  children: TAbstractFile[] = [];
}
export class MarkdownView extends ItemView {
  file: TFile | null = null;
  save = vi.fn(async () => {});
}
export const setIcon = vi.fn();
export const Platform = { isDesktopApp: true, isMacOS: true, isMobile: false };
export class Plugin extends Component {}
export class PluginSettingTab {}
export class Setting {}
export class Menu {}
export const Notice = vi.fn();

export const Vault = {
  recurseChildren(folder: TFolder, cb: (file: TAbstractFile) => void) {
    folder.children.forEach(cb);
  },
};

export const normalizePath = (path: string) => path.replace(/^\/+|\/+$/g, "") || "/";
export const parseFrontMatterTags = () => null;
export function debounce(fn: () => void, timeout = 0, resetTimer = false) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    if (timer && !resetTimer) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      fn();
    }, timeout);
  };
}
