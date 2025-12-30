<script>
  import { gameStore, RESOURCE_TYPES } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';
  import { calculateCurvePath, getPointOnCurve } from '$lib/utils/geometry';

  let { connections, nodes, packets = [], activeLine = null } = $props();

  // Default belt color (no resources flowing)
  const BELT_COLOR = '#334155'; // slate-700

  // Node dimensions for port positioning
  const NODE_WIDTH = 192; // w-48 = 12rem = 192px
  const NODE_HEIGHT = 80; // approximate height
  const PORT_OFFSET_Y = NODE_HEIGHT - 12; // ports are near bottom

  // Junction dimensions (32x48)
  const JUNCTION_WIDTH = 32;
  const JUNCTION_HEIGHT = 48;

  function getNodePortPosition(node, portType, portIndex = 0) {
    const isJunction = node.type === 'junction';

    if (isJunction) {
      // Junction: rectangular splitter with 1 input, 2 outputs
      if (portType === 'output') {
        // Two outputs: top (index 0) and bottom (index 1)
        const yOffset = portIndex === 0 ? 15 : JUNCTION_HEIGHT - 15;
        return { x: node.x + JUNCTION_WIDTH, y: node.y + yOffset };
      } else {
        // Single input on left, centered
        return { x: node.x, y: node.y + JUNCTION_HEIGHT / 2 };
      }
    } else {
      // Regular node: ports at bottom
      if (portType === 'output') {
        return { x: node.x + NODE_WIDTH - 20, y: node.y + PORT_OFFSET_Y };
      } else {
        return { x: node.x + 20, y: node.y + PORT_OFFSET_Y };
      }
    }
  }

  // Get port index from connection's fromPort (e.g., 'output0' -> 0)
  function getPortIndex(fromPort) {
    if (!fromPort || fromPort === 'output') return 0;
    const match = fromPort.match(/output(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  function getConnectionPath(connection) {
    const fromNode = nodes.find(n => n.id === connection.from);
    const toNode = nodes.find(n => n.id === connection.to);

    if (!fromNode || !toNode) return '';

    const portIndex = getPortIndex(connection.fromPort);
    const fromPos = getNodePortPosition(fromNode, 'output', portIndex);
    const toPos = getNodePortPosition(toNode, 'input');

    return calculateCurvePath(fromPos.x, fromPos.y, toPos.x, toPos.y);
  }

  // Get the control points for a connection (for packet positioning)
  function getConnectionPoints(connection) {
    const fromNode = nodes.find(n => n.id === connection.from);
    const toNode = nodes.find(n => n.id === connection.to);

    if (!fromNode || !toNode) return null;

    const portIndex = getPortIndex(connection.fromPort);
    const fromPos = getNodePortPosition(fromNode, 'output', portIndex);
    const toPos = getNodePortPosition(toNode, 'input');

    return { from: fromPos, to: toPos };
  }

  // Get shape type for a resource
  function getResourceShape(resourceType) {
    // Ores = circle
    if (['iron', 'copper', 'coal', 'silicon'].includes(resourceType)) return 'circle';
    // Plates = square
    if (['ironPlate'].includes(resourceType)) return 'square';
    // Wires = oval
    if (['copperWire'].includes(resourceType)) return 'oval';
    // Circuits = diamond
    if (['circuit', 'advancedCircuit'].includes(resourceType)) return 'diamond';
    // Science = hexagon
    if (['redScience', 'greenScience'].includes(resourceType)) return 'hexagon';
    return 'circle'; // default
  }

  // Get packet position along a bezier curve
  function getPacketPosition(packet) {
    const connection = connections.find(c => c.id === packet.connectionId);
    if (!connection) return null;

    const points = getConnectionPoints(connection);
    if (!points) return null;

    // Use the geometry utility to get point on curve
    const pos = getPointOnCurve(points.from, points.to, packet.progress);
    return {
      x: pos.x,
      y: pos.y,
      color: RESOURCE_TYPES[packet.resourceType]?.color || '#f59e0b',
      shape: getResourceShape(packet.resourceType)
    };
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
  <!-- Connection lines (belts) -->
  <g id="connections-group">
    {#each connections as connection (connection.id)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <path
        id={connection.id}
        class="connection-line cursor-pointer"
        d={getConnectionPath(connection)}
        style="stroke: {BELT_COLOR};"
        onclick={(e) => handleConnectionClick(e, connection.id)}
      />
    {/each}
  </g>

  <!-- Flowing resource packets -->
  <g id="packets-group">
    {#each packets as packet (packet.id)}
      {@const pos = getPacketPosition(packet)}
      {#if pos}
        <!-- Outer glow -->
        {#if pos.shape === 'circle'}
          <circle cx={pos.x} cy={pos.y} r="10" fill={pos.color} opacity="0.3" />
          <circle cx={pos.x} cy={pos.y} r="7" fill={pos.color} class="packet-dot" />
          <circle cx={pos.x} cy={pos.y} r="3" fill="white" opacity="0.5" />
        {:else if pos.shape === 'square'}
          <rect x={pos.x - 9} y={pos.y - 9} width="18" height="18" fill={pos.color} opacity="0.3" rx="2" />
          <rect x={pos.x - 6} y={pos.y - 6} width="12" height="12" fill={pos.color} class="packet-dot" rx="1" />
          <rect x={pos.x - 2} y={pos.y - 2} width="4" height="4" fill="white" opacity="0.5" />
        {:else if pos.shape === 'diamond'}
          <polygon points="{pos.x},{pos.y - 11} {pos.x + 11},{pos.y} {pos.x},{pos.y + 11} {pos.x - 11},{pos.y}" fill={pos.color} opacity="0.3" />
          <polygon points="{pos.x},{pos.y - 7} {pos.x + 7},{pos.y} {pos.x},{pos.y + 7} {pos.x - 7},{pos.y}" fill={pos.color} class="packet-dot" />
          <polygon points="{pos.x},{pos.y - 3} {pos.x + 3},{pos.y} {pos.x},{pos.y + 3} {pos.x - 3},{pos.y}" fill="white" opacity="0.5" />
        {:else if pos.shape === 'oval'}
          <ellipse cx={pos.x} cy={pos.y} rx="12" ry="7" fill={pos.color} opacity="0.3" />
          <ellipse cx={pos.x} cy={pos.y} rx="8" ry="5" fill={pos.color} class="packet-dot" />
          <ellipse cx={pos.x} cy={pos.y} rx="3" ry="2" fill="white" opacity="0.5" />
        {:else if pos.shape === 'hexagon'}
          {@const r = 10}
          {@const ri = 7}
          {@const rc = 3}
          <polygon points="{pos.x},{pos.y-r} {pos.x+r*0.866},{pos.y-r*0.5} {pos.x+r*0.866},{pos.y+r*0.5} {pos.x},{pos.y+r} {pos.x-r*0.866},{pos.y+r*0.5} {pos.x-r*0.866},{pos.y-r*0.5}" fill={pos.color} opacity="0.3" />
          <polygon points="{pos.x},{pos.y-ri} {pos.x+ri*0.866},{pos.y-ri*0.5} {pos.x+ri*0.866},{pos.y+ri*0.5} {pos.x},{pos.y+ri} {pos.x-ri*0.866},{pos.y+ri*0.5} {pos.x-ri*0.866},{pos.y-ri*0.5}" fill={pos.color} class="packet-dot" />
          <polygon points="{pos.x},{pos.y-rc} {pos.x+rc*0.866},{pos.y-rc*0.5} {pos.x+rc*0.866},{pos.y+rc*0.5} {pos.x},{pos.y+rc} {pos.x-rc*0.866},{pos.y+rc*0.5} {pos.x-rc*0.866},{pos.y-rc*0.5}" fill="white" opacity="0.5" />
        {/if}
      {/if}
    {/each}
  </g>

  {#if activeLine}
    <path
      id="active-line"
      class="connection-line preview"
      d={activeLine}
    />
  {/if}
</svg>

<style>
  svg {
    pointer-events: none;
  }

  .packet-dot {
    filter: drop-shadow(0 0 4px currentColor);
  }
</style>
