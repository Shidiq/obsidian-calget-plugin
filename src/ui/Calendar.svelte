<svelte:options immutable />

<script lang="ts">
  import type { Moment } from "moment";
  import { onDestroy } from "svelte";

  import { canReadCalendar } from "src/agenda/helper";
  import { refreshAgenda } from "src/agenda/sync";
  import type { ISettings } from "src/settings";

  import CalendarBase from "./calendar/Calendar.svelte";
  import { configureGlobalMomentLocale } from "./calendar/localization";
  import type { ICalendarSource } from "./calendar/types";
  import { followToday } from "./calendar/utils";
  import {
    activeFile,
    dailyNotes,
    refreshing,
    settings,
    weeklyNotes,
  } from "./stores";

  let today: Moment;
  let previousToday = window.moment();

  $: today = getToday($settings);
  $: follow(today);

  export let displayedMonth: Moment = previousToday;
  export let sources: ICalendarSource[];
  export let onHoverDay: (date: Moment, event: MouseEvent) => void;
  export let onHoverWeek: (date: Moment, event: MouseEvent) => void;
  export let onClickDay: (date: Moment, isMetaPressed: boolean) => void;
  export let onClickWeek: (date: Moment, isMetaPressed: boolean) => void;
  export let onContextMenuDay: (date: Moment, event: MouseEvent) => void;
  export let onContextMenuWeek: (date: Moment, event: MouseEvent) => void;

  export function tick() {
    today = window.moment();
  }

  function getToday(settings: ISettings) {
    configureGlobalMomentLocale(settings.localeOverride, settings.weekStart);
    dailyNotes.reindex();
    weeklyNotes.reindex();
    return window.moment();
  }

  // Runs on every change of `today`, because any file event can be the first
  // to notice that midnight has passed, not just the heartbeat.
  function follow(newToday: Moment) {
    displayedMonth = followToday(displayedMonth, previousToday, newToday);
    previousToday = newToday;
  }

  // 1 minute heartbeat to keep `today` reflecting the current day
  const heartbeat = setInterval(tick, 1000 * 60);

  onDestroy(() => {
    clearInterval(heartbeat);
  });
</script>

<CalendarBase
  {sources}
  {today}
  {onHoverDay}
  {onHoverWeek}
  {onContextMenuDay}
  {onContextMenuWeek}
  {onClickDay}
  {onClickWeek}
  bind:displayedMonth
  localeData={today.localeData()}
  selectedId={$activeFile}
  showWeekNums={$settings.showWeeklyNote}
/>

{#if canReadCalendar()}
  <button class="refresh" disabled={$refreshing} on:click={refreshAgenda}>
    {$refreshing ? "Mengambil agenda…" : "Refresh agenda"}
  </button>
{/if}

<style>
  .refresh {
    margin: 0.5em 8px;
    width: calc(100% - 16px);
  }
</style>
