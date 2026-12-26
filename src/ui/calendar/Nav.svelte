<script lang="ts">
  import type { Moment } from "moment";

  import Arrow from "./Arrow.svelte";

  export let displayedMonth: Moment;
  export let today: Moment;
  export let titleId: string;

  export let resetDisplayedMonth: () => void;
  export let incrementDisplayedMonth: () => void;
  export let decrementDisplayedMonth: () => void;

  // `displayedMonth` keeps the locale it was created with
  $: title = displayedMonth.clone().locale(today.locale());
</script>

<div class="nav">
  <h3 id={titleId} class="title" aria-live="polite">
    <span class="month">{title.format("MMM")}</span>
    <span class="year">{title.format("YYYY")}</span>
  </h3>
  <Arrow
    direction="left"
    onClick={decrementDisplayedMonth}
    tooltip="Bulan sebelumnya"
  />
  <button
    type="button"
    class="clickable-icon reset-button"
    on:click={resetDisplayedMonth}
  >
    Hari ini
  </button>
  <Arrow
    direction="right"
    onClick={incrementDisplayedMonth}
    tooltip="Bulan berikutnya"
  />
</div>

<style>
  .nav {
    align-items: center;
    display: flex;
    margin-bottom: var(--size-4-2);
  }

  .title {
    color: var(--text-normal);
    font-size: var(--font-ui-large);
    font-weight: var(--font-semibold);
    margin: 0 auto 0 var(--size-4-1);
    white-space: nowrap;
  }

  .month {
    text-transform: capitalize;
  }

  .year {
    color: var(--text-muted);
    font-weight: var(--font-normal);
  }

  .reset-button {
    color: var(--text-muted);
    font-size: var(--font-ui-smaller);
    white-space: nowrap;
  }

  .reset-button:hover {
    color: var(--text-normal);
  }

  :global(.is-mobile) .reset-button {
    font-size: var(--font-ui-small);
    min-height: 44px;
    min-width: 44px;
  }
</style>
