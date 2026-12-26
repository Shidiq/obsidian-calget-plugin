import { Notice, type TFile } from "obsidian";

import type { ISettings } from "src/settings";
import { createConfirmationDialog } from "src/ui/modal";

interface INoteKind {
  title: string;
  filename: string;
  create: () => Promise<TFile | undefined>;
}

/**
 * Create a note and open it, asking first if the user
 * wants that.
 */
export async function tryToCreateNote(
  { title, filename, create }: INoteKind,
  inNewSplit: boolean,
  settings: ISettings,
  cb?: (newFile: TFile) => void
): Promise<void> {
  const createFile = async () => {
    try {
      const note = await create();
      if (!note) {
        // `create` has already told the user why.
        return;
      }
      await window.app.workspace
        .getLeaf(inNewSplit ? "split" : false)
        .openFile(note, { active: true });
      cb?.(note);
    } catch (err) {
      console.error(`[CalGet] Failed to create '${filename}'`, err);
      new Notice(`CalGet: gagal membuat ${filename}.`);
    }
  };

  if (settings.shouldConfirmBeforeCreate) {
    createConfirmationDialog({
      cta: "Buat",
      onAccept: createFile,
      text: `File ${filename} belum ada. Buat sekarang?`,
      title,
    });
  } else {
    await createFile();
  }
}
