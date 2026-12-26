<svelte:options immutable />

<script lang="ts">
  import type { IDayMetadata } from "./types";

  export let metadata: Promise<Required<IDayMetadata>>;
</script>

{#await metadata then resolvedMeta}
  <slot metadata="{resolvedMeta}" />
{/await}
