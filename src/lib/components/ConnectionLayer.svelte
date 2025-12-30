<script>
  import { gameStore } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';
  import { calculateCurvePath, getPortWorldPosition } from '$lib/utils/geometry';

  let { connections, viewport, activeLine = null } = $props();

  function getConnectionPath(connection) {
    if (typeof document === 'undefined') return '';

    const fromNode = document.getElementById(connection.from);
    const toNode = document.getElementById(connection.to);

    if (!fromNode || !toNode) return '';

    const fromPort = fromNode.querySelector('.output-port');
    const toPort = toNode.querySelector('.input-port');

    if (!fromPort || !toPort) return '';

    const from = getPortWorldPosition(fromPort, viewport);
    const to = getPortWorldPosition(toPort, viewport);

    return calculateCurvePath(from.x, from.y, to.x, to.y);
  }

  function handleConnectionClick(e, connId) {
    e.stopPropagation();
    gameStore.removeConnection(connId);
    toast.show('Belt Dismantled');
  }
</script>

<svg
  id="svg-layer"
  class="absolute inset-0 pointer-events-none w-[5000px] h-[5000px]"
>
  <g id="connections-group">
    {#each connections as connection (connection.id)}
      <path
        id={connection.id}
        class="connection-line active"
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
    />
  {/if}
</svg>
