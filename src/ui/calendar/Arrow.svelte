<script lang="ts">
  export let onClick: () => void;
  export let tooltip: string;
  export let direction: "left" | "right";
</script>

<button
  type="button"
  class="clickable-icon arrow"
  class:right={direction === "right"}
  aria-label={tooltip}
  on:click={onClick}
>
  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="m15 18-6-6 6-6" />
  </svg>
</button>

<style>
  .right svg {
    transform: rotate(180deg);
  }

  svg {
    fill: none;
    height: var(--icon-s);
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2;
    width: var(--icon-s);
  }

  :global(.is-mobile) .arrow {
    min-height: 44px;
    min-width: 44px;
  }
</style>
