<script lang="ts">
  import type { Moment } from "moment";
  import { setIcon } from "obsidian";

  import { canReadCalendar } from "src/agenda/helper";
  import { agendaPanel, showAgenda } from "src/agenda/panel";
  import { refreshAgenda } from "src/agenda/sync";
  import { openEventNote } from "src/io/eventNote";

  import { isMetaPressed, uniqueId } from "./calendar/utils";
  import { refreshing, selectedDate, settings } from "./stores";

  export let date: Moment;
  export let today: Moment;

  const headingId = uniqueId();
  const isMac = canReadCalendar();
  const icon = (el: HTMLElement) => setIcon(el, "refresh-cw");

  // Strings, so that only a real change counts.
  $: day = date.format("YYYYMMDD");
  $: options = JSON.stringify([
    $settings.agendaCalendars,
    $settings.agendaShowLocation,
    $settings.agendaShowCalendar,
  ]);
  // Without Calendar the list comes from the note, and `today` is renewed
  // whenever a note changes, for example when a sync brings a new agenda.
  $: noteVersion = isMac ? null : today;
  $: load(day, options, $selectedDate, noteVersion);

  function load(..._causes: unknown[]) {
    void showAgenda(date);
  }

  $: panel = $agendaPanel;
  $: isBusy = panel.kind === "loading" || $refreshing;
  $: heading = date.clone().locale(today.locale()).format("dddd, D MMM");
</script>

<section class="agenda" aria-labelledby={headingId} aria-busy={isBusy}>
  <header>
    <h4 id={headingId}>{heading}</h4>
    {#if isMac}
      <button
        type="button"
        class="clickable-icon refresh"
        class:is-busy={$refreshing}
        aria-label={$refreshing ? "Mengambil agenda…" : "Refresh agenda"}
        aria-disabled={$refreshing}
        on:click={refreshAgenda}
        use:icon
      />
    {/if}
  </header>

  {#if panel.kind === "items" && panel.items.length}
    <ul>
      {#each panel.items as { time, title, location, calendar, color }}
        <li style:--calget-color={color || null}>
          <button
            type="button"
            class="clickable-icon item"
            on:click={(e) =>
              openEventNote(title, window.moment(panel.day), isMetaPressed(e))}
          >
            {#if time}
              <span class="time">{time}</span>
            {/if}
            <span class="title">{title}</span>
            {#if location || calendar}
              <span class="detail">
                {[location, calendar].filter(Boolean).join(" · ")}
              </span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p
      class:is-problem={panel.kind === "denied" || panel.kind === "error"}
      role="status"
    >
      {#if panel.kind === "loading"}
        Mengambil agenda…
      {:else if panel.kind === "items"}
        Tidak ada agenda
      {:else}
        {panel.text}
      {/if}
    </p>
  {/if}
</section>

<style>
  .agenda {
    border-top: 1px solid var(--background-modifier-border);
    margin-top: var(--size-4-3);
    padding-top: var(--size-4-2);
  }

  header {
    align-items: center;
    display: flex;
    gap: var(--size-4-2);
    justify-content: space-between;
    min-height: var(--input-height);
  }

  h4 {
    color: var(--text-normal);
    font-size: var(--font-ui-medium);
    font-weight: var(--font-semibold);
    margin: 0 0 0 var(--size-4-1);
  }

  ul {
    list-style: none;
    margin: var(--size-4-1) 0 0;
    padding: 0;
  }

  li {
    border-left: 3px solid var(--calget-color, var(--background-modifier-border));
    margin: 0 0 var(--size-4-2) var(--size-4-1);
  }

  .item {
    align-items: flex-start;
    border-radius: 0 var(--radius-s) var(--radius-s) 0;
    flex-direction: column;
    font-size: var(--font-ui-small);
    line-height: var(--line-height-tight);
    overflow-wrap: anywhere;
    padding: var(--size-2-1) var(--size-4-2);
    text-align: left;
    white-space: normal;
    width: 100%;
  }

  .item:hover {
    background-color: var(--background-modifier-hover);
  }

  :global(.is-mobile) .item {
    min-height: 44px;
  }

  .time,
  .detail {
    color: var(--text-muted);
    font-size: var(--font-ui-smaller);
  }

  .time {
    font-variant-numeric: tabular-nums;
  }

  .title {
    color: var(--text-normal);
  }

  p {
    color: var(--text-muted);
    font-size: var(--font-ui-small);
    margin: var(--size-4-1);
  }

  .is-problem {
    color: var(--text-error);
  }

  .item:focus-visible,
  .refresh:focus-visible {
    box-shadow: 0 0 0 2px var(--background-primary),
      0 0 0 4px var(--text-normal);
  }

  @media (prefers-reduced-motion: no-preference) {
    .is-busy :global(svg) {
      animation: calget-spin 1s linear infinite;
    }
  }

  @keyframes -global-calget-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
