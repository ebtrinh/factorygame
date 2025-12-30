<script>
  import { onMount } from 'svelte';
  import { gameStore } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';
  import { snapToGrid, screenToWorld, calculateCurvePath, getPortWorldPosition } from '$lib/utils/geometry';
  import Node from './Node.svelte';
  import ConnectionLayer from './ConnectionLayer.svelte';
  import Minimap from './Minimap.svelte';

  let gameState = $state({ nodes: [], connections: [], viewport: { scale: 1, panX: 0, panY: 0 } });

  $effect(() => {
    const unsubscribe = gameStore.subscribe(value => {
      gameState = value;
    });
    return () => unsubscribe();
  });

  let canvasElement = $state(null);
  let viewportElement = $state(null);
  let canvasSize = $state({ width: 800, height: 600 });

  // Track canvas size for minimap
  $effect(() => {
    if (!canvasElement) return;

    const updateSize = () => {
      canvasSize = {
        width: canvasElement.clientWidth,
        height: canvasElement.clientHeight
      };
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(canvasElement);

    return () => resizeObserver.disconnect();
  });

  // Interaction state
  let draggingNode = $state(null);
  let dragOffset = $state({ x: 0, y: 0 });
  let linkingPort = $state(null);
  let activeLine = $state(null);
  let isPanning = $state(false);
  let mousePos = $state({ x: 0, y: 0 });

  // Handle drop from sidebar
  function handleDrop(e) {
    e.preventDefault();
    const type = e.dataTransfer.getData('nodeType');
    if (!type || !canvasElement) return;

    const rect = canvasElement.getBoundingClientRect();
    const world = screenToWorld(e.clientX, e.clientY, gameState.viewport, rect);

    const x = snapToGrid(world.x - 80);
    const y = snapToGrid(world.y - 40);

    gameStore.addNode(type, x, y);
    toast.show(`${type} module online`);
  }

  function handleDragOver(e) {
    e.preventDefault();
  }

  // Node dragging
  function handleNodeStartDrag(node, e) {
    draggingNode = node;
    dragOffset = {
      x: (e.clientX / gameState.viewport.scale) - node.x,
      y: (e.clientY / gameState.viewport.scale) - node.y
    };
  }

  // Connection linking
  function handleStartLink(nodeId, portType, e) {
    linkingPort = { nodeId, type: portType };
    updateActiveLine(e);
  }

  function handleEndLink(nodeId, portType, e) {
    if (linkingPort && linkingPort.nodeId !== nodeId && linkingPort.type !== portType) {
      const from = linkingPort.type === 'output' ? linkingPort.nodeId : nodeId;
      const to = linkingPort.type === 'input' ? linkingPort.nodeId : nodeId;
      gameStore.addConnection(from, to);
    }
    resetLinking();
  }

  function updateActiveLine(e) {
    if (!linkingPort || !viewportElement) return;

    const node = document.getElementById(linkingPort.nodeId);
    if (!node) return;

    const port = node.querySelector(`.${linkingPort.type}-port`);
    if (!port) return;

    const from = getPortWorldPosition(port, gameState.viewport);
    const viewportRect = viewportElement.getBoundingClientRect();

    const x2 = (e.clientX - viewportRect.left) / gameState.viewport.scale;
    const y2 = (e.clientY - viewportRect.top) / gameState.viewport.scale;

    activeLine = calculateCurvePath(from.x, from.y, x2, y2);
  }

  function resetLinking() {
    linkingPort = null;
    activeLine = null;
  }

  // Pan and Zoom
  function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.2, Math.min(3, gameState.viewport.scale * delta));

    if (!canvasElement) return;
    const rect = canvasElement.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldX = (mouseX - gameState.viewport.panX) / gameState.viewport.scale;
    const worldY = (mouseY - gameState.viewport.panY) / gameState.viewport.scale;

    const panX = mouseX - worldX * newScale;
    const panY = mouseY - worldY * newScale;

    gameStore.setViewport(newScale, panX, panY);
  }

  function handleMouseDown(e) {
    if (e.button === 2 || e.button === 1) {
      isPanning = true;
      if (canvasElement) canvasElement.style.cursor = 'grabbing';
      e.preventDefault();
    }
  }

  function handleMouseMove(e) {
    mousePos = { x: e.clientX, y: e.clientY };

    if (isPanning) {
      gameStore.updateViewport({
        panX: gameState.viewport.panX + e.movementX,
        panY: gameState.viewport.panY + e.movementY
      });
      return;
    }

    if (draggingNode) {
      const worldX = e.clientX / gameState.viewport.scale - dragOffset.x;
      const worldY = e.clientY / gameState.viewport.scale - dragOffset.y;

      const snappedX = snapToGrid(worldX);
      const snappedY = snapToGrid(worldY);

      gameStore.updateNodePosition(draggingNode.id, snappedX, snappedY);
    }

    if (linkingPort) {
      updateActiveLine(e);
    }
  }

  function handleMouseUp() {
    isPanning = false;
    if (canvasElement) canvasElement.style.cursor = 'default';
    draggingNode = null;
    resetLinking(); // Always cancel any in-progress connection
  }

  function handleContextMenu(e) {
    e.preventDefault();
  }

  onMount(() => {
    // Initialize with some example nodes
    gameStore.addNode('extractor', 100, 200, 'ext_01');
    gameStore.addNode('assembler', 500, 200, 'asm_01');
    gameStore.addConnection('ext_01', 'asm_01');
  });
</script>

<svelte:window
  onmousemove={handleMouseMove}
  onmouseup={handleMouseUp}
/>

<main
  bind:this={canvasElement}
  id="canvas"
  class="flex-1 relative overflow-hidden outline-none bg-slate-950"
  tabindex="0"
  ondrop={handleDrop}
  ondragover={handleDragOver}
  onwheel={handleWheel}
  onmousedown={handleMouseDown}
  oncontextmenu={handleContextMenu}
>
  <div
    bind:this={viewportElement}
    id="viewport"
    class="absolute inset-0"
    style="transform: translate({gameState.viewport.panX}px, {gameState.viewport.panY}px) scale({gameState.viewport.scale}); transform-origin: 0 0; will-change: transform;"
  >
    <!-- Grid background that moves with viewport -->
    <div class="absolute canvas-grid" style="width: 10000px; height: 10000px; left: -5000px; top: -5000px;"></div>
    <ConnectionLayer
      connections={gameState.connections}
      nodes={gameState.nodes}
      {activeLine}
    />

    <div id="nodes-container" class="absolute inset-0" style="pointer-events: none;">
      {#each gameState.nodes as node (node.id)}
        <Node
          {node}
          onStartDrag={handleNodeStartDrag}
          onStartLink={handleStartLink}
          onEndLink={handleEndLink}
        />
      {/each}
    </div>
  </div>

  <Minimap
    nodes={gameState.nodes}
    connections={gameState.connections}
    viewport={gameState.viewport}
    {canvasSize}
  />
</main>
