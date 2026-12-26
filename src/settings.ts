import { type App, PluginSettingTab, Setting } from "obsidian";
import { appHasDailyNotesPluginLoaded } from "obsidian-daily-notes-interface";

import {
  canReadCalendar,
  describeError,
  fetchCalendars,
  type ICalendarInfo,
} from "src/agenda/helper";
import {
  DEFAULT_AGENDA_HEADING,
  DEFAULT_WEEK_FORMAT,
  DEFAULT_WORDS_PER_DOT,
  NOTES_HEADINGS,
} from "src/constants";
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

  // Agenda settings
  agendaAutoFill: boolean;
  agendaHeading: string;
  /** Empty means: follow the language. */
  notesHeading: string;
  agendaShowLocation: boolean;
  agendaShowCalendar: boolean;
  /** Ids of the calendars to include, or null for all of them. */
  agendaCalendars: string[] | null;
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
  shouldConfirmBeforeCreate: false,
  weekStart: "locale",

  wordsPerDot: DEFAULT_WORDS_PER_DOT,

  showWeeklyNote: false,
  weeklyNoteFormat: "",
  weeklyNoteTemplate: "",
  weeklyNoteFolder: "",

  localeOverride: "system-default",

  agendaAutoFill: true,
  agendaHeading: DEFAULT_AGENDA_HEADING,
  notesHeading: "",
  agendaShowLocation: true,
  agendaShowCalendar: false,
  agendaCalendars: null,
});

export function appHasPeriodicNotesPluginLoaded(): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { plugins } = window.app as any;
  return !!plugins.getPlugin("periodic-notes")?.settings?.weekly?.enabled;
}

/** A full heading line: "Agenda" becomes "## Agenda". */
export function normalizeHeading(value: string): string {
  const heading = value.trim();
  if (!heading.replace(/^#+/, "").trim()) {
    return DEFAULT_AGENDA_HEADING;
  }
  return /^#{1,6}\s/.test(heading)
    ? heading
    : `## ${heading.replace(/^#+/, "").trim()}`;
}

/** The heading for the user's own text: their choice, or by language. */
export function getNotesHeading({ notesHeading }: ISettings): string {
  const isIndonesian = window.moment.locale() === "id";
  return notesHeading || NOTES_HEADINGS[isIndonesian ? "id" : "en"];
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

    this.addAgendaSettings();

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

  addAgendaSettings(): void {
    this.containerEl.createEl("h3", { text: "Agenda" });

    if (!canReadCalendar()) {
      this.containerEl.createEl("p", {
        cls: "setting-item-description",
        text: "Pengambilan agenda hanya tersedia di Mac. Di perangkat ini, agenda yang sudah ditulis tetap terbaca lewat sinkronisasi vault.",
      });
      return;
    }

    const { options } = this.plugin;

    const access = new Setting(this.containerEl)
      .setName("Akses Calendar")
      .setDesc("Memeriksa…");
    const calendarsEl = this.containerEl.createDiv();
    const check = async (request: boolean) => {
      try {
        const calendars = await fetchCalendars(request);
        access.setDesc(`Diizinkan. ${calendars.length} kalender ditemukan.`);
        this.addCalendarToggles(calendarsEl, calendars);
      } catch (err) {
        const message = describeError(err);
        access.setDesc(message[0].toUpperCase() + message.slice(1));
        calendarsEl.empty();
      }
    };
    access.addButton((button) =>
      button.setButtonText("Uji akses").onClick(async () => {
        button.setDisabled(true);
        access.setDesc("Memeriksa…");
        await check(true);
        button.setDisabled(false);
      })
    );
    void check(false);

    new Setting(this.containerEl)
      .setName("Isi agenda saat tanggal diklik")
      .setDesc("Jika mati, agenda hanya ditulis lewat Refresh agenda")
      .addToggle((toggle) =>
        toggle
          .setValue(options.agendaAutoFill)
          .onChange((agendaAutoFill) =>
            this.plugin.writeOptions({ agendaAutoFill })
          )
      );

    new Setting(this.containerEl)
      .setName("Heading agenda")
      .setDesc("Agenda ditulis di bawah heading ini, di bagian atas daily note")
      .addText((textfield) =>
        textfield
          .setPlaceholder(DEFAULT_AGENDA_HEADING)
          .setValue(options.agendaHeading)
          .onChange((value) =>
            this.plugin.writeOptions({ agendaHeading: normalizeHeading(value) })
          )
      );

    new Setting(this.containerEl)
      .setName("Heading catatan")
      .setDesc(
        "Ditambahkan di atas teks Anda bila note belum punya heading. Kosongkan untuk mengikuti bahasa."
      )
      .addText((textfield) =>
        textfield
          .setPlaceholder(getNotesHeading({ ...options, notesHeading: "" }))
          .setValue(options.notesHeading)
          .onChange((value) =>
            this.plugin.writeOptions({
              notesHeading: value.trim() && normalizeHeading(value),
            })
          )
      );

    new Setting(this.containerEl)
      .setName("Tampilkan lokasi")
      .setDesc("Tautan rapat di kolom lokasi tidak pernah ditulis")
      .addToggle((toggle) =>
        toggle
          .setValue(options.agendaShowLocation)
          .onChange((agendaShowLocation) =>
            this.plugin.writeOptions({ agendaShowLocation })
          )
      );

    new Setting(this.containerEl)
      .setName("Tampilkan nama kalender")
      .addToggle((toggle) =>
        toggle
          .setValue(options.agendaShowCalendar)
          .onChange((agendaShowCalendar) =>
            this.plugin.writeOptions({ agendaShowCalendar })
          )
      );
  }

  private addCalendarToggles(
    containerEl: HTMLElement,
    calendars: ICalendarInfo[]
  ): void {
    containerEl.empty();
    const all = calendars.map(({ id }) => id);
    const isIncluded = (id: string) =>
      this.plugin.options.agendaCalendars?.includes(id) ?? true;

    calendars.forEach(({ id, title, account }) => {
      new Setting(containerEl)
        .setName(title)
        .setDesc(account)
        .addToggle((toggle) =>
          toggle.setValue(isIncluded(id)).onChange((value) => {
            const included = all.filter((other) =>
              other === id ? value : isIncluded(other)
            );
            // Back to "all", so that calendars added later are included too.
            const agendaCalendars =
              included.length === all.length ? null : included;
            return this.plugin.writeOptions({ agendaCalendars });
          })
        );
    });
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
