<script>
  import { gameStore } from '$lib/stores/gameStore';

  let { nodes, connections, viewport, canvasSize = { width: 800, height: 600 } } = $props();

  const MINIMAP_WIDTH = 200;
  const MINIMAP_HEIGHT = 150;
  const WORLD_SIZE = 2000; // Visible world area to show in minimap

  // Calculate scale to fit world in minimap
  const minimapScale = Math.min(MINIMAP_WIDTH / WORLD_SIZE, MINIMAP_HEIGHT / WORLD_SIZE);

  // Calculate viewport rectangle in minimap coordinates
  function getViewportRect() {
    const viewWidth = canvasSize.width / viewport.scale;
    const viewHeight = canvasSize.height / viewport.scale;
    const viewX = -viewport.panX / viewport.scale;
    const viewY = -viewport.panY / viewport.scale;

    return {
      x: (viewX + WORLD_SIZE / 2) * minimapScale,
      y: (viewY + WORLD_SIZE / 2) * minimapScale,
      width: viewWidth * minimapScale,
      height: viewHeight * minimapScale
    };
  }

  // Get node position in minimap coordinates
  function getMinimapNodePos(node) {
    return {
      x: (node.x + WORLD_SIZE / 2) * minimapScale,
      y: (node.y + WORLD_SIZE / 2) * minimapScale
    };
  }

  // Handle click on minimap to navigate
  function handleMinimapClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert minimap click to world coordinates
    const worldX = (clickX / minimapScale) - WORLD_SIZE / 2;
    const worldY = (clickY / minimapScale) - WORLD_SIZE / 2;

    // Center the viewport on this position
    const viewWidth = canvasSize.width / viewport.scale;
    const viewHeight = canvasSize.height / viewport.scale;

    const newPanX = -(worldX - viewWidth / 2) * viewport.scale;
    const newPanY = -(worldY - viewHeight / 2) * viewport.scale;

    gameStore.setViewport(viewport.scale, newPanX, newPanY);
  }

  // Handle double-click to zoom out and center
  function handleMinimapDblClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert minimap click to world coordinates
    const worldX = (clickX / minimapScale) - WORLD_SIZE / 2;
    const worldY = (clickY / minimapScale) - WORLD_SIZE / 2;

    // Zoom out to 50% and center on clicked position
    const newScale = 0.5;
    const viewWidth = canvasSize.width / newScale;
    const viewHeight = canvasSize.height / newScale;

    const newPanX = -(worldX - viewWidth / 2) * newScale;
    const newPanY = -(worldY - viewHeight / 2) * newScale;

    gameStore.setViewport(newScale, newPanX, newPanY);
  }

  let viewRect = $derived(getViewportRect());
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="absolute top-4 right-4 bg-slate-900/90 border border-slate-700 rounded-lg overflow-hidden shadow-2xl z-50"
  style="width: {MINIMAP_WIDTH}px; height: {MINIMAP_HEIGHT}px;"
  onclick={handleMinimapClick}
  ondblclick={handleMinimapDblClick}
>
  <!-- Minimap header -->
  <div class="absolute top-0 left-0 right-0 bg-slate-800/80 px-2 py-1 text-[8px] text-slate-500 uppercase tracking-widest z-10">
    Minimap
  </div>

  <!-- Grid background -->
  <div
    class="absolute inset-0 opacity-30"
    style="background-image: linear-gradient(#1e293b 1px, transparent 1px), linear-gradient(90deg, #1e293b 1px, transparent 1px); background-size: 10px 10px;"
  ></div>

  <!-- Nodes -->
  <svg class="absolute inset-0 w-full h-full">
    <!-- Connections -->
    {#each connections as conn}
      {@const fromNode = nodes.find(n => n.id === conn.from)}
      {@const toNode = nodes.find(n => n.id === conn.to)}
      {#if fromNode && toNode}
        {@const from = getMinimapNodePos(fromNode)}
        {@const to = getMinimapNodePos(toNode)}
        <line
          x1={from.x + 4}
          y1={from.y + 3}
          x2={to.x + 4}
          y2={to.y + 3}
          stroke="#f59e0b"
          stroke-width="1"
          opacity="0.6"
        />
      {/if}
    {/each}

    <!-- Node dots -->
    {#each nodes as node}
      {@const pos = getMinimapNodePos(node)}
      {@const colors = { extractor: '#f59e0b', assembler: '#3b82f6', splitter: '#a855f7', depot: '#22c55e', lab: '#06b6d4', junction: '#64748b', foundry: '#ef4444' }}
      {#if node.type === 'junction'}
        <!-- Junction shown as small splitter shape -->
        <polygon
          points="{pos.x},{pos.y + 3} {pos.x + 5},{pos.y} {pos.x + 5},{pos.y + 6}"
          fill={colors[node.type]}
        />
      {:else}
        <rect
          x={pos.x}
          y={pos.y}
          width="8"
          height="6"
          fill={colors[node.type] || '#64748b'}
          rx="1"
        />
      {/if}
    {/each}

    <!-- Viewport rectangle -->
    <rect
      x={viewRect.x}
      y={viewRect.y}
      width={viewRect.width}
      height={viewRect.height}
      fill="transparent"
      stroke="#f59e0b"
      stroke-width="1.5"
      stroke-dasharray="4,2"
      opacity="0.8"
    />
  </svg>

  <!-- Click hint -->
  <div class="absolute bottom-1 right-1 text-[7px] text-slate-600">
    Click to navigate
  </div>
</div>
