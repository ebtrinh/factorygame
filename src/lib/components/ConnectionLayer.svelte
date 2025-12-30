<script>
  import { gameStore } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';
  import { calculateCurvePath } from '$lib/utils/geometry';

  let { connections, nodes, activeLine = null } = $props();

  // Node dimensions for port positioning
  const NODE_WIDTH = 192; // w-48 = 12rem = 192px
  const NODE_HEIGHT = 80; // approximate height
  const PORT_OFFSET_Y = NODE_HEIGHT - 12; // ports are near bottom

  function getConnectionPath(connection) {
    const fromNode = nodes.find(n => n.id === connection.from);
    const toNode = nodes.find(n => n.id === connection.to);

    if (!fromNode || !toNode) return '';

    // Output port is on the right side of the node
    const fromX = fromNode.x + NODE_WIDTH - 20;
    const fromY = fromNode.y + PORT_OFFSET_Y;

    // Input port is on the left side of the node
    const toX = toNode.x + 20;
    const toY = toNode.y + PORT_OFFSET_Y;

    return calculateCurvePath(fromX, fromY, toX, toY);
  }

  function handleConnectionClick(e, connId) {
    e.preventDefault();
    e.stopPropagation();
    gameStore.removeConnection(connId);
    toast.show('Belt Dismantled');
  }
</script>

<svg
  id="svg-layer"
  class="absolute inset-0 w-[5000px] h-[5000px]"
>
  <g id="connections-group">
    {#each connections as connection (connection.id)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <path
        id={connection.id}
        class="connection-line active cursor-pointer"
        d={getConnectionPath(connection)}
        onclick={(e) => handleConnectionClick(e, connection.id)}
      />
    {/each}
  </g>

  {#if activeLine}
    <path
      id="active-line"
      class="connection-line active"
      d={activeLine}
      style="pointer-events: none;"
    />
  {/if}
</svg>

<style>
  svg {
    pointer-events: none;
  }

  svg path.connection-line {
    pointer-events: stroke;
  }

  svg path.connection-line:hover {
    stroke: #ef4444 !important;
    cursor: pointer;
  }
</style>
