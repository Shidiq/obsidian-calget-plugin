import type momentType from "moment";
import { type App, Plugin } from "obsidian";

import { canReadCalendar } from "./agenda/helper";
import { refreshAgenda } from "./agenda/sync";
import { VIEW_TYPE_CALENDAR } from "./constants";
import {
  appHasPeriodicNotesPluginLoaded,
  CalendarSettingsTab,
  defaultSettings,
  type ISettings,
} from "./settings";
import { settings } from "./ui/stores";
import CalendarView from "./view";

declare global {
  interface Window {
    app: App;
    moment: typeof momentType;
  }
}

export default class CalendarPlugin extends Plugin {
  public options: ISettings = defaultSettings;

  async onload(): Promise<void> {
    this.register(
      settings.subscribe((value) => {
        this.options = value;
      })
    );

    this.registerView(VIEW_TYPE_CALENDAR, (leaf) => new CalendarView(leaf));
    this.registerHoverLinkSource(VIEW_TYPE_CALENDAR, {
      display: this.manifest.name,
      defaultMod: true,
    });

    this.addCommand({
      id: "show-calendar-view",
      name: "Buka kalender",
      callback: () => this.getView(true),
    });

    this.addCommand({
      id: "open-weekly-note",
      name: "Buka weekly note",
      checkCallback: (checking) => {
        if (checking) {
          return !appHasPeriodicNotesPluginLoaded();
        }
        this.getView(false).then((view) =>
          view?.openOrCreateWeeklyNote(window.moment(), false)
        );
      },
    });

    this.addCommand({
      id: "reveal-active-note",
      name: "Tampilkan note aktif di kalender",
      callback: async () => (await this.getView(true))?.revealActiveNote(),
    });

    this.addCommand({
      id: "refresh-agenda",
      name: "Refresh agenda",
      checkCallback: (checking) => {
        if (!canReadCalendar()) {
          return false;
        }
        if (!checking) {
          void refreshAgenda();
        }
        return true;
      },
    });

    await this.loadOptions();

    this.addSettingTab(new CalendarSettingsTab(this.app, this));

    this.app.workspace.onLayoutReady(() => this.getView(false));
  }

  /** The calendar view, opened in the right sidebar if there is none yet. */
  private async getView(reveal: boolean): Promise<CalendarView | null> {
    const leaf = await this.app.workspace.ensureSideLeaf(
      VIEW_TYPE_CALENDAR,
      "right",
      { active: false, reveal }
    );
    await leaf.loadIfDeferred();
    return leaf.view instanceof CalendarView ? leaf.view : null;
  }

  async loadOptions(): Promise<void> {
    const options = await this.loadData();
    settings.update((old) => ({ ...old, ...options }));
  }

  async writeOptions(changes: Partial<ISettings>): Promise<void> {
    settings.update((old) => ({ ...old, ...changes }));
    await this.saveData(this.options);
  }
}
