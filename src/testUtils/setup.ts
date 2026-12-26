import "moment/locale/en-gb";
import "moment/locale/id";

import moment from "moment";
import { afterEach, beforeEach, vi } from "vitest";

import { createApp } from "./app";

// The parts of Obsidian's HTMLElement extensions that the plugin uses.
Object.assign(HTMLElement.prototype, {
  createEl(this: HTMLElement, tag: string, options?: { text?: string }) {
    const el = this.appendChild(document.createElement(tag));
    el.textContent = options?.text ?? "";
    return el;
  },
  createDiv(this: HTMLElement, _cls: string, cb?: (el: HTMLElement) => void) {
    const el = this.appendChild(document.createElement("div"));
    cb?.(el);
    return el;
  },
});

beforeEach(() => {
  moment.locale("en");
  window.moment = moment;
  window.app = createApp();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});
