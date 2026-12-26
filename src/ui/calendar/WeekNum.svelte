<svelte:options immutable />

<script lang="ts">
  import type { Moment } from "moment";
  import { getDateUID } from "obsidian-daily-notes-interface";

  import Dot from "./Dot.svelte";
  import { EMPTY_METADATA } from "./metadata";
  import type { IDayMetadata } from "./types";
  import { getStartOfWeek, isMetaPressed } from "./utils";

  // Properties
  export let weekNum: number;
  export let days: Moment[];
  export let metadata: Promise<Required<IDayMetadata>>;

  // Event handlers
  export let onHover: (date: Moment, event: MouseEvent) => void;
  export let onClick: (date: Moment, isMetaPressed: boolean) => void;
  export let onContextMenu: (date: Moment, event: MouseEvent) => void;

  // Global state;
  export let selectedId: string | null = null;

  // See Day.svelte
  let resolved = EMPTY_METADATA;
  $: resolve(metadata);
  async function resolve(promise: typeof metadata) {
    const result = await promise;
    if (promise === metadata) {
      resolved = result;
    }
  }

  let startOfWeek: Moment;
  $: startOfWeek = getStartOfWeek(days);
</script>

<td>
  <button
    type="button"
    class={`clickable-icon week-num ${resolved.classes.join(" ")}`}
    class:active={selectedId === getDateUID(days[0], "week")}
    aria-label={`Pekan ${weekNum}`}
    data-tooltip-delay="1000"
    on:click={(e) => onClick(startOfWeek, isMetaPressed(e))}
    on:contextmenu={(e) => onContextMenu(days[0], e)}
    on:pointerover={(e) => onHover(startOfWeek, e)}
  >
    {weekNum}
    <span class="dot-container">
      {#each resolved.dots as dot}
        <Dot className={dot.className} isFilled={dot.isFilled} />
      {/each}
    </span>
  </button>
</td>

<style>
  td {
    border-right: 1px solid var(--background-modifier-border);
    padding: 1px;
  }

  .week-num {
    --calget-dot: var(--text-faint);

    border-radius: var(--radius-s);
    color: var(--text-muted);
    flex-direction: column;
    font-size: var(--font-ui-smaller);
    gap: 2px;
    line-height: 1.2;
    padding: var(--size-2-2) 0;
    width: 100%;
  }

  .week-num:hover {
    background-color: var(--background-modifier-hover);
  }

  .active,
  .active:hover {
    --calget-dot: var(--text-on-accent);

    background-color: var(--interactive-accent);
    color: var(--text-on-accent);
  }

  .week-num:focus-visible {
    box-shadow: 0 0 0 2px var(--background-primary),
      0 0 0 4px var(--text-normal);
  }

  .dot-container {
    display: flex;
    justify-content: center;
    min-height: 6px;
  }

  :global(.is-mobile) .week-num {
    min-height: 44px;
    min-width: 44px;
  }
</style>
