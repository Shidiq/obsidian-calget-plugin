import { expect, it, vi } from "vitest";

import { ConfirmationModal } from "./modal";

it("closes even when the accept handler throws", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const modal = new ConfirmationModal(window.app, {
    cta: "Buat",
    title: "",
    text: "",
    onAccept: async () => {
      throw new Error("disk full");
    },
  });
  const [, accept] = modal.contentEl.querySelectorAll("button");
  accept.click();
  await vi.waitFor(() => expect(modal.close).toHaveBeenCalled());
});
