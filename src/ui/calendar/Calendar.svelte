<svelte:options immutable />

<!-- From obsidian-calendar-ui 0.3.12 by Liam Cain (MIT, see LICENSE here). -->
<script lang="ts">
  import type { Locale, Moment } from "moment";
  import { tick } from "svelte";

  import Day from "./Day.svelte";
  import Nav from "./Nav.svelte";
  import WeekNum from "./WeekNum.svelte";
  import { getDailyMetadata, getWeeklyMetadata } from "./metadata";
  import type { ICalendarSource, IMonth } from "./types";
  import { getDaysOfWeek, getMonth, moveByKey, uniqueId } from "./utils";

  // Localization
  export let localeData: Locale;

  // Settings
  export let showWeekNums: boolean = false;

  // Event Handlers
  export let onHoverDay: (date: Moment, event: MouseEvent) => void;
  export let onHoverWeek: (date: Moment, event: MouseEvent) => void;
  export let onContextMenuDay: (date: Moment, event: MouseEvent) => void;
  export let onContextMenuWeek: (date: Moment, event: MouseEvent) => void;
  export let onClickDay: (date: Moment, isMetaPressed: boolean) => void;
  export let onClickWeek: (date: Moment, isMetaPressed: boolean) => void;

  // External sources (All optional)
  export let sources: ICalendarSource[] = [];
  export let selectedDate: Moment;
  /** The id of the active note, for the week numbers. */
  export let selectedId: string | null;

  // Override-able local state
  export let today: Moment = window.moment();
  export let displayedMonth = today;

  let month: IMonth;
  let daysOfWeek: string[];

  const titleId = uniqueId();
  let grid: HTMLTableElement;
  let focusedDate: Moment | null = null;

  // Moment changes a locale in place, so `localeData` stays the same object
  // when only the first day of the week changes.
  $: firstDayOfWeek = today && localeData.firstDayOfWeek();
  $: month = getMonth(displayedMonth, localeData, firstDayOfWeek);
  $: daysOfWeek = getDaysOfWeek(today, localeData);

  // A click moves the keyboard's place along with it
  $: selectedDate, (focusedDate = null);
  $: tabDate =
    [focusedDate, selectedDate, today].find((date) =>
      date?.isSame(displayedMonth, "month")
    ) ?? displayedMonth.clone().startOf("month");

  async function onKeydown(date: Moment, event: KeyboardEvent) {
    const target = moveByKey(date, event.key);
    if (!target || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (!target.isSame(displayedMonth, "month")) {
      displayedMonth = target;
    }
    focusedDate = target;
    await tick();
    grid.querySelector<HTMLElement>('[role="gridcell"] [tabindex="0"]')?.focus();
  }

  // Exports
  export function incrementDisplayedMonth() {
    displayedMonth = displayedMonth.clone().add(1, "month");
  }

  export function decrementDisplayedMonth() {
    displayedMonth = displayedMonth.clone().subtract(1, "month");
  }

  export function resetDisplayedMonth() {
    displayedMonth = today.clone();
  }
</script>

<Nav
  {titleId}
  {today}
  {displayedMonth}
  {incrementDisplayedMonth}
  {decrementDisplayedMonth}
  {resetDisplayedMonth}
/>
<table class="calendar" role="grid" aria-labelledby={titleId} bind:this={grid}>
  <thead>
    <tr>
      {#if showWeekNums}
        <th scope="col">Pkn</th>
      {/if}
      {#each daysOfWeek as dayOfWeek}
        <th scope="col">{dayOfWeek}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each month as week (week.weekNum)}
      <tr>
        {#if showWeekNums}
          <WeekNum
            {...week}
            metadata={getWeeklyMetadata(sources, week.days[0], today)}
            onClick={onClickWeek}
            onContextMenu={onContextMenuWeek}
            onHover={onHoverWeek}
            {selectedId}
          />
        {/if}
        {#each week.days as day (day.format("YYYYMMDD"))}
          <Day
            date={day}
            {today}
            {displayedMonth}
            {selectedDate}
            {tabDate}
            {onKeydown}
            onClick={onClickDay}
            onContextMenu={onContextMenuDay}
            onHover={onHoverDay}
            metadata={getDailyMetadata(sources, day, today)}
          />
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .calendar {
    border-collapse: collapse;
    table-layout: fixed;
    width: 100%;
  }

  th {
    color: var(--text-muted);
    font-size: var(--font-ui-smaller);
    font-weight: var(--font-normal);
    overflow: hidden;
    padding: var(--size-4-1) 0;
    text-align: center;
  }
</style>
