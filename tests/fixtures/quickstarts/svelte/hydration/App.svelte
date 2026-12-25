<script lang="ts">
  import { Timeline } from '@chronaxis/svelte';

  let visible = $state(true);
  let activations = $state(0);
</script>

<button onclick={() => visible = !visible}>Toggle timeline</button>
{#if visible}
  <Timeline
    id="timeline"
    rows={[{ id: 'release', label: 'Release' }]}
    items={[{ id: 'review', rowId: 'release', label: 'Review', start: 10, end: 70 }]}
    initialRange={{ start: 0, end: 100 }}
    onItemClick={() => activations++}
  />
{/if}
<p role="status">Activations: {activations}</p>
