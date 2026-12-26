<script lang="ts">
  export let className: string = "";
  export let isFilled: boolean;
</script>

<svg
  aria-hidden="true"
  class={`dot ${isFilled ? "filled" : "hollow"} ${className}`}
  viewBox="0 0 6 6"
  xmlns="http://www.w3.org/2000/svg"
>
  <circle cx="3" cy="3" r="2" />
</svg>

<style>
  /* The day sets --calget-dot, because a selected day has another background. */
  .dot {
    height: 6px;
    margin: 0 1px;
    width: 6px;
  }

  .filled {
    fill: var(--calget-dot);
  }

  .hollow {
    fill: none;
    stroke: var(--calget-dot);
  }
</style>
