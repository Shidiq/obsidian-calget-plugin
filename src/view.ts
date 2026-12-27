import type { Moment } from "moment";
import {
  debounce,
  type HoverPopover,
  ItemView,
  type TAbstractFile,
  TFile,
  type WorkspaceLeaf,
} from "obsidian";
import {
  createDailyNote,
  DEFAULT_DAILY_NOTE_FORMAT,
  getDailyNote,
  getDailyNoteSettings,
  getDateFromFile,
  getDateFromPath,
  getWeeklyNote,
} from "obsidian-daily-notes-interface";
import { get } from "svelte/store";

import { fillAgenda } from "src/agenda/sync";
import { TRIGGER_ON_OPEN, VIEW_TYPE_CALENDAR } from "src/constants";
import { tryToCreateNote } from "src/io/createNote";
import {
  createWeeklyNote,
  getWeekFromBasename,
  getWeeklyNoteSettings,
} from "src/io/weeklyNotes";
import { defaultSettings, type ISettings } from "src/settings";

import Calendar from "./ui/Calendar.svelte";
import { showFileMenu } from "./ui/fileMenu";
import {
  customTagsSource,
  streakSource,
  tasksSource,
  wordCountSource,
} from "./ui/sources";
import {
  activeFile,
  dailyNotes,
  selectedDate,
  settings,
  weeklyNotes,
} from "./ui/stores";

/** Events that follow each other within this time share one update. */
const BURST_MS = 500;

const getDailyFormat = () =>
  getDailyNoteSettings().format || DEFAULT_DAILY_NOTE_FORMAT;

export default class CalendarView extends ItemView {
  hoverPopover: HoverPopover | null = null;
  private calendar?: Calendar;
  private settings: ISettings = defaultSettings;
  private lastCreated = 0;
  private readonly tickSoon = debounce(() => this.calendar?.tick(), 200);
  private readonly indexSoon = debounce(() => this.index(), BURST_MS);
  // Moving or deleting a folder sends one event for every note in it.
  private readonly reindexSoon = debounce(() => this.reindex(), 200, true);

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);

    this.openOrCreateDailyNote = this.openOrCreateDailyNote.bind(this);
    this.openOrCreateWeeklyNote = this.openOrCreateWeeklyNote.bind(this);

    this.reindex = this.reindex.bind(this);
    this.onFileCreated = this.onFileCreated.bind(this);
    this.onFileDeleted = this.onFileDeleted.bind(this);
    this.onFileModified = this.onFileModified.bind(this);
    this.onFileOpen = this.onFileOpen.bind(this);

    this.onHoverDay = this.onHoverDay.bind(this);
    this.onHoverWeek = this.onHoverWeek.bind(this);

    this.onContextMenuDay = this.onContextMenuDay.bind(this);
    this.onContextMenuWeek = this.onContextMenuWeek.bind(this);

    this.registerEvent(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.app.workspace as any).on(
        "periodic-notes:settings-updated",
        this.reindex
      )
    );
    this.registerEvent(this.app.vault.on("create", this.onFileCreated));
    this.registerEvent(this.app.vault.on("delete", this.onFileDeleted));
    this.registerEvent(this.app.vault.on("modify", this.onFileModified));
    // Tags are only known once the note is indexed, some time after "modify".
    this.registerEvent(
      this.app.metadataCache.on("changed", this.onFileModified)
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (
          file instanceof TFile &&
          (getDateFromFile(file, "day") ||
            getWeekFromBasename(file.basename) ||
            getDateFromPath(oldPath, "day") ||
            getWeekFromBasename(oldPath.replace(/^.*\/|\.[^.]*$/g, "")))
        ) {
          this.reindexSoon();
        }
      })
    );
    this.registerEvent(this.app.workspace.on("file-open", this.onFileOpen));

    this.register(
      settings.subscribe((val) => {
        this.settings = val;

        // Refresh the calendar if settings change
        this.calendar?.tick();
      })
    );
  }

  getViewType(): string {
    return VIEW_TYPE_CALENDAR;
  }

  getDisplayText(): string {
    return "CalGet";
  }

  getIcon(): string {
    return "calendar-with-checkmark";
  }

  async onClose(): Promise<void> {
    this.calendar?.$destroy();
    this.calendar = undefined;
  }

  async onOpen(): Promise<void> {
    // Integration point: external plugins can listen for `calendar:open`
    // to feed in additional sources.
    const sources = [
      customTagsSource,
      streakSource,
      wordCountSource,
      tasksSource,
    ];
    this.app.workspace.trigger(TRIGGER_ON_OPEN, sources);

    this.calendar = new Calendar({
      target: this.contentEl,
      props: {
        onClickDay: this.openOrCreateDailyNote,
        onClickWeek: this.openOrCreateWeeklyNote,
        onHoverDay: this.onHoverDay,
        onHoverWeek: this.onHoverWeek,
        onContextMenuDay: this.onContextMenuDay,
        onContextMenuWeek: this.onContextMenuWeek,
        sources,
      },
    });
    this.app.workspace.onLayoutReady(() => this.updateActiveFile());
  }

  private onHoverDay(date: Moment, event: MouseEvent): void {
    const note = getDailyNote(date, get(dailyNotes));
    this.triggerHover(event, date.format(getDailyFormat()), note);
  }

  private onHoverWeek(date: Moment, event: MouseEvent): void {
    const { format } = getWeeklyNoteSettings();
    const note = getWeeklyNote(date, get(weeklyNotes));
    this.triggerHover(event, date.format(format), note);
  }

  private triggerHover(
    event: MouseEvent,
    linktext: string,
    note: TFile | null
  ): void {
    this.app.workspace.trigger("hover-link", {
      event,
      source: VIEW_TYPE_CALENDAR,
      hoverParent: this,
      targetEl: event.currentTarget,
      linktext,
      sourcePath: note?.path ?? "",
    });
  }

  private onContextMenuDay(date: Moment, event: MouseEvent): void {
    const note = getDailyNote(date, get(dailyNotes));
    if (!note) {
      // If no file exists for a given day, show nothing.
      return;
    }
    showFileMenu(this.app, note, {
      x: event.pageX,
      y: event.pageY,
    });
  }

  private onContextMenuWeek(date: Moment, event: MouseEvent): void {
    const note = getWeeklyNote(date, get(weeklyNotes));
    if (!note) {
      // If no file exists for a given day, show nothing.
      return;
    }
    showFileMenu(this.app, note, {
      x: event.pageX,
      y: event.pageY,
    });
  }

  private index(): void {
    dailyNotes.reindex();
    weeklyNotes.reindex();
    this.calendar?.tick();
  }

  private reindex(): void {
    this.index();
    this.updateActiveFile();
  }

  private onFileDeleted(file: TAbstractFile): void {
    if (
      file instanceof TFile &&
      (getDateFromFile(file, "day") || getWeekFromBasename(file.basename))
    ) {
      this.reindexSoon();
    }
  }

  private onFileModified(file: TAbstractFile): void {
    if (
      file instanceof TFile &&
      (getDateFromFile(file, "day") || getWeekFromBasename(file.basename))
    ) {
      this.tickSoon();
    }
  }

  private onFileCreated(file: TAbstractFile): void {
    if (
      !(file instanceof TFile) ||
      !this.app.workspace.layoutReady ||
      !this.calendar
    ) {
      return;
    }
    if (!getDateFromFile(file, "day") && !getWeekFromBasename(file.basename)) {
      return;
    }
    // A single new note must be known at once: a second click on its day would
    // try to create it again. A sync can bring in hundreds.
    const isBurst = Date.now() - this.lastCreated < BURST_MS;
    this.lastCreated = Date.now();
    if (isBurst) {
      this.indexSoon();
    } else {
      this.index();
    }
  }

  private onFileOpen(): void {
    if (this.app.workspace.layoutReady) {
      this.updateActiveFile();
    }
  }

  private updateActiveFile(): void {
    const file = this.app.workspace.getActiveFile();
    activeFile.setFile(file);
    const date = file && getDateFromFile(file, "day");
    if (date) {
      selectedDate.set(date);
    }
    this.calendar?.tick();
  }

  public revealActiveNote(): void {
    const file = this.app.workspace.getActiveFile();
    if (!file) {
      return;
    }
    const displayedMonth =
      getDateFromFile(file, "day") ?? getWeekFromBasename(file.basename);
    if (displayedMonth) {
      this.calendar?.$set({ displayedMonth });
    }
  }

  async openOrCreateWeeklyNote(
    date: Moment,
    inNewSplit: boolean
  ): Promise<void> {
    const existingFile = getWeeklyNote(date, get(weeklyNotes));
    if (existingFile) {
      await this.openNote(existingFile, inNewSplit);
      return;
    }
    const startOfWeek = date.clone().startOf("week");
    await tryToCreateNote(
      {
        title: "Weekly note baru",
        filename: startOfWeek.format(getWeeklyNoteSettings().format),
        create: () => createWeeklyNote(startOfWeek),
      },
      inNewSplit,
      this.settings,
      (file) => activeFile.setFile(file)
    );
  }

  async openOrCreateDailyNote(
    date: Moment,
    inNewSplit: boolean
  ): Promise<void> {
    selectedDate.set(date);
    const existingFile = getDailyNote(date, get(dailyNotes));
    if (existingFile) {
      await this.openNote(existingFile, inNewSplit);
      await fillAgenda(existingFile, date, false);
      return;
    }
    await tryToCreateNote(
      {
        title: "Daily note baru",
        filename: date.format(getDailyFormat()),
        create: () => createDailyNote(date),
      },
      inNewSplit,
      this.settings,
      (file) => {
        activeFile.setFile(file);
        void fillAgenda(file, date, true);
      }
    );
  }

  private async openNote(file: TFile, inNewSplit: boolean): Promise<void> {
    await this.app.workspace
      .getLeaf(inNewSplit ? "split" : false)
      .openFile(file, { active: true });
    activeFile.setFile(file);
  }
}
