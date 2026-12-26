<svelte:options immutable />

<script lang="ts">
  import type { Moment } from "moment";

  import Dot from "./Dot.svelte";
  import { EMPTY_METADATA } from "./metadata";
  import type { IDayMetadata } from "./types";
  import { isMetaPressed } from "./utils";

  // Properties
  export let date: Moment;
  export let metadata: Promise<Required<IDayMetadata>>;
  export let onHover: (date: Moment, event: MouseEvent) => void;
  export let onClick: (date: Moment, isMetaPressed: boolean) => void;
  export let onContextMenu: (date: Moment, event: MouseEvent) => void;
  export let onKeydown: (date: Moment, event: KeyboardEvent) => void;

  // Global state
  export let today: Moment;
  export let displayedMonth: Moment;
  export let selectedDate: Moment;
  /** The one day that Tab stops at; the arrow keys reach the others. */
  export let tabDate: Moment;

  // Keeps the old metadata until the new is there. Rebuilding the button in
  // between would flicker and lose the keyboard focus.
  let resolved = EMPTY_METADATA;
  $: resolve(metadata);
  async function resolve(promise: typeof metadata) {
    const result = await promise;
    if (promise === metadata) {
      resolved = result;
    }
  }

  $: isSelected = date.isSame(selectedDate, "day");
  $: isToday = date.isSame(today, "day");
  $: hasNote = resolved.classes.includes("has-note");
  $: label =
    date.clone().locale(today.locale()).format("dddd, D MMMM YYYY") +
    (hasNote ? ", ada note" : "");
</script>

<td role="gridcell" aria-selected={isSelected}>
  <button
    type="button"
    class={`clickable-icon day ${resolved.classes.join(" ")}`}
    class:active={isSelected}
    class:adjacent-month={!date.isSame(displayedMonth, "month")}
    class:today={isToday}
    data-date={date.clone().locale("en").format("YYYY-MM-DD")}
    data-tooltip-delay="1000"
    aria-label={label}
    aria-current={isToday ? "date" : undefined}
    tabindex={date.isSame(tabDate, "day") ? 0 : -1}
    on:click={(e) => onClick(date, isMetaPressed(e))}
    on:contextmenu={(e) => onContextMenu(date, e)}
    on:keydown={(e) => onKeydown(date, e)}
    on:pointerover={(e) => onHover(date, e)}
    {...resolved.dataAttributes}
  >
    {date.format("D")}
    <span class="dot-container">
      {#each resolved.dots as dot}
        <Dot className={dot.className} isFilled={dot.isFilled} />
      {/each}
    </span>
  </button>
</td>

<style>
  td {
    padding: 1px;
  }

  .day {
    --calget-dot: var(--text-muted);

    border: 1px solid transparent;
    border-radius: var(--radius-s);
    color: var(--text-muted);
    flex-direction: column;
    font-size: var(--font-ui-small);
    font-variant-numeric: tabular-nums;
    gap: 2px;
    line-height: 1.2;
    padding: var(--size-2-2) 0;
    width: 100%;
  }

  .day:hover {
    background-color: var(--background-modifier-hover);
  }

  .has-note {
    color: var(--text-normal);
    font-weight: var(--font-semibold);
  }

  .adjacent-month {
    --calget-dot: var(--text-faint);

    color: var(--text-faint);
  }

  .today {
    border-color: var(--interactive-accent);
    color: var(--text-accent);
    font-weight: var(--font-bold);
  }

  .active,
  .active:hover {
    --calget-dot: var(--text-on-accent);

    background-color: var(--interactive-accent);
    color: var(--text-on-accent);
  }

  .active:hover {
    background-color: var(--interactive-accent-hover);
  }

  /* Today and selected: a ring inside the filled cell. */
  .active.today {
    box-shadow: inset 0 0 0 1px var(--text-on-accent);
  }

  .day:focus-visible {
    box-shadow: 0 0 0 2px var(--background-primary),
      0 0 0 4px var(--text-normal);
    position: relative;
    z-index: 1;
  }

  .dot-container {
    display: flex;
    justify-content: center;
    min-height: 6px;
  }

  @media (prefers-reduced-motion: no-preference) {
    .day {
      transition:
        background-color 0.1s ease-in,
        color 0.1s ease-in;
    }
  }

  :global(.is-mobile) .day {
    font-size: var(--font-ui-medium);
    min-height: 44px;
    min-width: 44px;
  }
</style>
