import { type App, PluginSettingTab, Setting } from "obsidian";
import { appHasDailyNotesPluginLoaded } from "obsidian-daily-notes-interface";

import { DEFAULT_WEEK_FORMAT, DEFAULT_WORDS_PER_DOT } from "src/constants";
import {
  getBundledWeekSpec,
  type ILocaleOverride,
  type IWeekStartOption,
} from "src/ui/calendar/localization";

import type CalendarPlugin from "./main";

export interface ISettings {
  wordsPerDot: number;
  weekStart: IWeekStartOption;
  shouldConfirmBeforeCreate: boolean;

  // Weekly Note settings
  showWeeklyNote: boolean;
  weeklyNoteFormat: string;
  weeklyNoteTemplate: string;
  weeklyNoteFolder: string;

  localeOverride: ILocaleOverride;
}

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const defaultSettings: Readonly<ISettings> = Object.freeze({
  shouldConfirmBeforeCreate: true,
  weekStart: "locale",

  wordsPerDot: DEFAULT_WORDS_PER_DOT,

  showWeeklyNote: false,
  weeklyNoteFormat: "",
  weeklyNoteTemplate: "",
  weeklyNoteFolder: "",

  localeOverride: "system-default",
});

export function appHasPeriodicNotesPluginLoaded(): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { plugins } = window.app as any;
  return !!plugins.getPlugin("periodic-notes")?.settings?.weekly?.enabled;
}

export class CalendarSettingsTab extends PluginSettingTab {
  private plugin: CalendarPlugin;

  constructor(app: App, plugin: CalendarPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    this.containerEl.empty();

    if (!appHasDailyNotesPluginLoaded()) {
      this.containerEl.createDiv("calget-settings-banner", (banner) => {
        banner.createEl("h3", {
          text: "Plugin Daily notes belum aktif",
        });
        banner.createEl("p", {
          cls: "setting-item-description",
          text:
            "Aktifkan core plugin Daily notes, atau pasang Periodic Notes dari Community plugins, agar format dan folder daily note Anda terbaca.",
        });
      });
    }

    this.containerEl.createEl("h3", {
      text: "Umum",
    });
    this.addDotThresholdSetting();
    this.addWeekStartSetting();
    this.addConfirmCreateSetting();
    this.addShowWeeklyNoteSetting();

    if (
      this.plugin.options.showWeeklyNote &&
      !appHasPeriodicNotesPluginLoaded()
    ) {
      this.containerEl.createEl("h3", {
        text: "Weekly note",
      });
      this.containerEl.createEl("p", {
        cls: "setting-item-description",
        text:
          "Jika Periodic Notes dipasang dan weekly note di dalamnya aktif, setelan di sana yang dipakai.",
      });
      this.addWeeklyNoteFormatSetting();
      this.addWeeklyNoteTemplateSetting();
      this.addWeeklyNoteFolderSetting();
    }

    this.containerEl.createEl("h3", {
      text: "Lanjutan",
    });
    this.addLocaleOverrideSetting();
  }

  addDotThresholdSetting(): void {
    new Setting(this.containerEl)
      .setName("Kata per titik")
      .setDesc("Jumlah kata yang diwakili satu titik")
      .addText((textfield) => {
        textfield.setPlaceholder(String(DEFAULT_WORDS_PER_DOT));
        textfield.inputEl.type = "number";
        textfield.setValue(String(this.plugin.options.wordsPerDot));
        textfield.onChange(async (value) => {
          this.plugin.writeOptions({
            wordsPerDot: value !== "" ? Number(value) : DEFAULT_WORDS_PER_DOT,
          });
        });
      });
  }

  addWeekStartSetting(): void {
    const { moment } = window;

    const localizedWeekdays = moment.weekdays();
    const localeWeekStartNum = getBundledWeekSpec().dow;
    const localeWeekStart = moment.weekdays()[localeWeekStartNum];

    new Setting(this.containerEl)
      .setName("Awal pekan")
      .setDesc(
        "Pilih bawaan locale untuk mengikuti kebiasaan bahasa yang dipakai"
      )
      .addDropdown((dropdown) => {
        dropdown.addOption("locale", `Bawaan locale (${localeWeekStart})`);
        localizedWeekdays.forEach((day, i) => {
          dropdown.addOption(weekdays[i], day);
        });
        dropdown.setValue(this.plugin.options.weekStart);
        dropdown.onChange(async (value) => {
          this.plugin.writeOptions({
            weekStart: value as IWeekStartOption,
          });
        });
      });
  }

  addConfirmCreateSetting(): void {
    new Setting(this.containerEl)
      .setName("Konfirmasi sebelum membuat note")
      .setDesc("Tampilkan dialog sebelum note baru dibuat")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.options.shouldConfirmBeforeCreate);
        toggle.onChange(async (value) => {
          this.plugin.writeOptions({
            shouldConfirmBeforeCreate: value,
          });
        });
      });
  }

  addShowWeeklyNoteSetting(): void {
    new Setting(this.containerEl)
      .setName("Tampilkan nomor pekan")
      .setDesc("Tambahkan kolom nomor pekan di kalender")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.options.showWeeklyNote);
        toggle.onChange(async (value) => {
          this.plugin.writeOptions({ showWeeklyNote: value });
          this.display(); // show/hide weekly settings
        });
      });
  }

  addWeeklyNoteFormatSetting(): void {
    new Setting(this.containerEl)
      .setName("Format weekly note")
      .setDesc("Memakai sintaks format tanggal Moment.js")
      .addText((textfield) => {
        textfield.setValue(this.plugin.options.weeklyNoteFormat);
        textfield.setPlaceholder(DEFAULT_WEEK_FORMAT);
        textfield.onChange(async (value) => {
          this.plugin.writeOptions({ weeklyNoteFormat: value });
        });
      });
  }

  addWeeklyNoteTemplateSetting(): void {
    new Setting(this.containerEl)
      .setName("Template weekly note")
      .setDesc(
        "File yang dipakai sebagai template weekly note"
      )
      .addText((textfield) => {
        textfield.setValue(this.plugin.options.weeklyNoteTemplate);
        textfield.onChange(async (value) => {
          this.plugin.writeOptions({ weeklyNoteTemplate: value });
        });
      });
  }

  addWeeklyNoteFolderSetting(): void {
    new Setting(this.containerEl)
      .setName("Folder weekly note")
      .setDesc("Tempat weekly note baru disimpan")
      .addText((textfield) => {
        textfield.setValue(this.plugin.options.weeklyNoteFolder);
        textfield.onChange(async (value) => {
          this.plugin.writeOptions({ weeklyNoteFolder: value });
        });
      });
  }

  addLocaleOverrideSetting(): void {
    const { moment } = window;

    const sysLocale = navigator.language?.toLowerCase();

    new Setting(this.containerEl)
      .setName("Ganti locale")
      .setDesc(
        "Pilih bila ingin nama hari dan bulan berbeda dari bahasa sistem"
      )
      .addDropdown((dropdown) => {
        dropdown.addOption("system-default", `Sama dengan sistem (${sysLocale})`);
        moment.locales().forEach((locale) => {
          dropdown.addOption(locale, locale);
        });
        dropdown.setValue(this.plugin.options.localeOverride);
        dropdown.onChange(async (value) => {
          this.plugin.writeOptions({
            localeOverride: value as ILocaleOverride,
          });
        });
      });
  }
}
