<script lang="ts">
  import type { Moment } from "moment";

  import Arrow from "./Arrow.svelte";

  export let displayedMonth: Moment;
  export let today: Moment;

  export let resetDisplayedMonth: () => void;
  export let incrementDisplayedMonth: () => void;
  export let decrementDisplayedMonth: () => void;

  // `displayedMonth` keeps the locale it was created with
  $: title = displayedMonth.clone().locale(today.locale());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let isMobile = (window.app as any).isMobile;
</script>

<div class="nav" class:is-mobile="{isMobile}">
  <h3 class="title" on:click="{resetDisplayedMonth}">
    <span class="month">{title.format("MMM")}</span>
    <span class="year">{title.format("YYYY")}</span>
  </h3>
  <div class="right-nav">
    <Arrow
      direction="left"
      onClick="{decrementDisplayedMonth}"
      tooltip="Bulan sebelumnya"
    />
    <div class="reset-button" on:click="{resetDisplayedMonth}">
      Hari ini
    </div>
    <Arrow
      direction="right"
      onClick="{incrementDisplayedMonth}"
      tooltip="Bulan berikutnya"
    />
  </div>
</div>

<style>
  .nav {
    align-items: center;
    display: flex;
    margin: 0.6em 0 1em;
    padding: 0 8px;
    width: 100%;
  }

  .nav.is-mobile {
    padding: 0;
  }

  .title {
    color: var(--color-text-title);
    font-size: 1.5em;
    margin: 0;
  }

  .is-mobile .title {
    font-size: 1.3em;
  }

  .month {
    font-weight: 500;
    text-transform: capitalize;
  }

  .year {
    color: var(--interactive-accent);
  }

  .right-nav {
    display: flex;
    justify-content: center;
    margin-left: auto;
  }

  .reset-button {
    cursor: pointer;
    border-radius: 4px;
    color: var(--text-muted);
    font-size: 0.7em;
    font-weight: 600;
    letter-spacing: 1px;
    margin: 0 4px;
    padding: 0px 4px;
    text-transform: uppercase;
  }

  .is-mobile .reset-button {
    display: none;
  }
</style>
