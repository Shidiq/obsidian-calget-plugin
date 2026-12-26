import { tick } from "svelte";
import { beforeEach, expect, it, vi } from "vitest";

import { agendaPanel, type PanelState } from "src/agenda/panel";

import AgendaList from "./AgendaList.svelte";

// The panel's loading has tests of its own; here only its states matter.
vi.mock("src/agenda/panel", async (original) => ({
  ...(await original<typeof import("src/agenda/panel")>()),
  showAgenda: vi.fn(),
}));

let target: HTMLElement;

beforeEach(() => {
  target = document.body.appendChild(document.createElement("div"));
});

async function render(state: PanelState) {
  const date = window.moment("2026-12-27");
  const list = new AgendaList({ target, props: { date, today: date } });
  agendaPanel.set(state);
  await tick();
  const text = target.textContent?.replace(/\s+/g, " ").trim();
  const status = target.querySelector('[role="status"]')?.textContent?.trim();
  const isBusy = target.querySelector("section")?.getAttribute("aria-busy");
  list.$destroy();
  return { text, status, isBusy };
}

const day = "2026-12-27";
const item = {
  time: "09:00–10:00",
  title: "Rapat",
  location: "Ruang 1",
  calendar: "Kerja",
  color: "#aabbcc",
};

it("lists the events", async () => {
  const { text, status } = await render({ day, kind: "items", items: [item] });
  expect(text).toBe("Sunday, 27 Dec 09:00–10:00 Rapat Ruang 1 · Kerja");
  expect(status).toBeUndefined();
});

it.each<[PanelState, string, string]>([
  [{ day, kind: "loading" }, "Mengambil agenda…", "true"],
  [{ day, kind: "items", items: [] }, "Tidak ada agenda", "false"],
  [{ day, kind: "denied", text: "Izin ditolak" }, "Izin ditolak", "false"],
  [{ day, kind: "error", text: "Gagal" }, "Gagal", "false"],
])("shows the state %o", async (state, message, busy) => {
  const { status, isBusy } = await render(state);
  expect(status).toBe(message);
  expect(isBusy).toBe(busy);
});
