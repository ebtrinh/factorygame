<script>
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { gameStore, RECIPES, SCIENCE_RECIPES, NODE_TYPES, TECH_TREE } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';
  import { snapToGrid, screenToWorld, calculateCurvePath, getPortWorldPosition } from '$lib/utils/geometry';
  import Node from './Node.svelte';
  import ConnectionLayer from './ConnectionLayer.svelte';
  import Minimap from './Minimap.svelte';

  let gameState = $state({ nodes: [], connections: [], packets: [], viewport: { scale: 1, panX: 0, panY: 0 } });

  $effect(() => {
    const unsubscribe = gameStore.subscribe(value => {
      gameState = value;
    });
    return () => unsubscribe();
  });

  // Game loop constants
  const TICK_RATE = 50; // ms per tick
  const PACKET_SPEED = 0.03; // progress per tick (0 to 1) - faster for visibility
  const EXTRACTOR_RATE = 1500; // ms between productions - faster for testing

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

    const nodeConfig = NODE_TYPES[type];
    const cost = nodeConfig?.cost || {};

    // Check if player can afford the building (if costs are enabled)
    if (gameState.settings?.buildingCostsEnabled && Object.keys(cost).length > 0) {
      if (!gameStore.spendResources(cost)) {
        const missing = Object.entries(cost)
          .filter(([r, amt]) => (gameState.resources?.[r] || 0) < amt)
          .map(([r]) => r);
        toast.show(`Need more: ${missing.join(', ')}`);
        return;
      }
    }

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

    // Start game loop with proper delta time handling
    let lastTime = Date.now();
    let lastExtractorTime = {};
    let junctionOutputIndex = {}; // Track which output to use next for each junction

    // Check if a destination node can receive items (demand-based for junctions)
    function canReceive(destNodeId, state) {
      const destNode = state.nodes.find(n => n.id === destNodeId);
      if (!destNode) return false;

      // Junctions only accept if they have at least one output connection
      if (destNode.type === 'junction') {
        return state.connections.some(c => c.from === destNodeId);
      }

      return true; // Other nodes always accept
    }

    const gameLoop = setInterval(() => {
      const now = Date.now();
      let delta = now - lastTime;
      lastTime = now;

      // Cap delta to prevent huge jumps when tab is inactive
      if (delta > 200) delta = TICK_RATE;

      const state = get(gameStore);

      // Update packet positions with capped delta
      const packetProgress = (delta / 1000) * 0.6; // ~0.6 progress per second
      gameStore.updatePackets(packetProgress);

      // Process each node
      state.nodes.forEach(node => {
        // Extractors produce resources
        if (node.type === 'extractor' && node.producing) {
          const lastProd = lastExtractorTime[node.id] || 0;
          if (now - lastProd >= EXTRACTOR_RATE) {
            const outConn = state.connections.find(c => c.from === node.id);
            if (outConn && canReceive(outConn.to, state)) {
              gameStore.addPacket(outConn.id, node.producing);
              lastExtractorTime[node.id] = now;
            }
          }
        }

        // Assemblers craft recipes
        if (node.type === 'assembler' && node.recipe) {
          const recipe = RECIPES[node.recipe];
          if (!recipe) return;

          // First, try to send any output in inventory
          const [outputResource] = Object.keys(recipe.output);
          const outputAmount = node.inventory[outputResource] || 0;
          if (outputAmount > 0) {
            const outConn = state.connections.find(c => c.from === node.id);
            if (outConn && canReceive(outConn.to, state)) {
              gameStore.addPacket(outConn.id, outputResource);
              const newInventory = { ...node.inventory };
              newInventory[outputResource]--;
              if (newInventory[outputResource] <= 0) delete newInventory[outputResource];
              gameStore.updateNodeInventory(node.id, newInventory);
            }
          }

          if (node.isCrafting) {
            // Update craft progress
            const progressDelta = delta / recipe.craftTime;
            const newProgress = (node.craftProgress || 0) + progressDelta;
            if (newProgress >= 1) {
              // Crafting complete - add output to inventory
              const [outRes, outAmt] = Object.entries(recipe.output)[0];
              gameStore.addToNodeInventory(node.id, outRes, outAmt);
              gameStore.updateNodeCrafting(node.id, {
                isCrafting: false,
                craftProgress: 0
              });
            } else {
              gameStore.updateNodeCrafting(node.id, { craftProgress: newProgress });
            }
          } else {
            // Check if we have enough inputs to start crafting
            const hasInputs = Object.entries(recipe.inputs).every(
              ([resource, amount]) => (node.inventory[resource] || 0) >= amount
            );

            if (hasInputs) {
              // Consume inputs and start crafting
              const newInventory = { ...node.inventory };
              Object.entries(recipe.inputs).forEach(([resource, amount]) => {
                newInventory[resource] -= amount;
                if (newInventory[resource] <= 0) delete newInventory[resource];
              });

              gameStore.updateNodeCrafting(node.id, {
                inventory: newInventory,
                isCrafting: true,
                craftProgress: 0
              });
            }
          }
        }

        // Foundries craft science recipes (same logic as assemblers but using SCIENCE_RECIPES)
        if (node.type === 'foundry' && node.recipe) {
          const recipe = SCIENCE_RECIPES[node.recipe];
          if (!recipe) return;

          // First, try to send any output in inventory
          const [outputResource] = Object.keys(recipe.output);
          const outputAmount = node.inventory[outputResource] || 0;
          if (outputAmount > 0) {
            const outConn = state.connections.find(c => c.from === node.id);
            if (outConn && canReceive(outConn.to, state)) {
              gameStore.addPacket(outConn.id, outputResource);
              const newInventory = { ...node.inventory };
              newInventory[outputResource]--;
              if (newInventory[outputResource] <= 0) delete newInventory[outputResource];
              gameStore.updateNodeInventory(node.id, newInventory);
            }
          }

          if (node.isCrafting) {
            // Update craft progress
            const progressDelta = delta / recipe.craftTime;
            const newProgress = (node.craftProgress || 0) + progressDelta;
            if (newProgress >= 1) {
              // Crafting complete - add output to inventory
              const [outRes, outAmt] = Object.entries(recipe.output)[0];
              gameStore.addToNodeInventory(node.id, outRes, outAmt);
              gameStore.updateNodeCrafting(node.id, {
                isCrafting: false,
                craftProgress: 0
              });
            } else {
              gameStore.updateNodeCrafting(node.id, { craftProgress: newProgress });
            }
          } else {
            // Check if we have enough inputs to start crafting
            const hasInputs = Object.entries(recipe.inputs).every(
              ([resource, amount]) => (node.inventory[resource] || 0) >= amount
            );

            if (hasInputs) {
              // Consume inputs and start crafting
              const newInventory = { ...node.inventory };
              Object.entries(recipe.inputs).forEach(([resource, amount]) => {
                newInventory[resource] -= amount;
                if (newInventory[resource] <= 0) delete newInventory[resource];
              });

              gameStore.updateNodeCrafting(node.id, {
                inventory: newInventory,
                isCrafting: true,
                craftProgress: 0
              });
            }
          }
        }

        // Depots transfer inventory to global resources instantly
        if (node.type === 'depot') {
          const inv = node.inventory || {};
          const hasItems = Object.values(inv).some(v => v > 0);
          if (hasItems) {
            Object.entries(inv).forEach(([resource, amount]) => {
              if (amount > 0) {
                gameStore.addResource(resource, amount);
              }
            });
            gameStore.updateNodeInventory(node.id, {});
          }
        }

        // Junctions split resources between their 2 outputs (alternating)
        if (node.type === 'junction') {
          Object.entries(node.inventory || {}).forEach(([resource, amount]) => {
            if (amount > 0) {
              // Get all outgoing connections from this junction
              const outConns = state.connections.filter(c => c.from === node.id);
              if (outConns.length > 0) {
                // Get current output index for this junction, default to 0
                const currentIndex = junctionOutputIndex[node.id] || 0;
                // Try to find an output that can receive (check both if needed)
                let foundConn = null;
                for (let i = 0; i < outConns.length; i++) {
                  const connIndex = (currentIndex + i) % outConns.length;
                  const outConn = outConns[connIndex];
                  if (canReceive(outConn.to, state)) {
                    foundConn = outConn;
                    junctionOutputIndex[node.id] = (connIndex + 1) % Math.max(outConns.length, 2);
                    break;
                  }
                }

                if (foundConn) {
                  gameStore.addPacket(foundConn.id, resource);
                  const newInventory = { ...node.inventory };
                  newInventory[resource]--;
                  if (newInventory[resource] <= 0) delete newInventory[resource];
                  gameStore.updateNodeInventory(node.id, newInventory);
                }
              }
            }
          });
        }

        // Regular splitters pass through (single output)
        if (node.type === 'splitter') {
          Object.entries(node.inventory || {}).forEach(([resource, amount]) => {
            if (amount > 0) {
              const outConn = state.connections.find(c => c.from === node.id);
              if (outConn && canReceive(outConn.to, state)) {
                gameStore.addPacket(outConn.id, resource);
                const newInventory = { ...node.inventory };
                newInventory[resource]--;
                if (newInventory[resource] <= 0) delete newInventory[resource];
                gameStore.updateNodeInventory(node.id, newInventory);
              }
            }
          });
        }

        // Labs consume science for research
        if (node.type === 'lab' && state.research?.current) {
          const currentResearch = TECH_TREE[state.research.current];
          if (currentResearch) {
            // Get sciences needed for this research
            const neededSciences = Object.keys(currentResearch.cost);
            const progress = state.research.progress?.[state.research.current] || {};

            // Try to consume one science pack of each type that's still needed
            Object.entries(node.inventory || {}).forEach(([resource, amount]) => {
              if (amount > 0 && neededSciences.includes(resource)) {
                const alreadyContributed = progress[resource] || 0;
                const stillNeeded = currentResearch.cost[resource] - alreadyContributed;

                if (stillNeeded > 0) {
                  // Consume this science
                  gameStore.addResearchProgress(state.research.current, resource, 1);
                  const newInventory = { ...node.inventory };
                  newInventory[resource]--;
                  if (newInventory[resource] <= 0) delete newInventory[resource];
                  gameStore.updateNodeInventory(node.id, newInventory);
                }
              }
            });
          }
        }
      });
    }, TICK_RATE);

    return () => clearInterval(gameLoop);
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
      packets={gameState.packets}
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
