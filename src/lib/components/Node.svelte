<script>
  import { gameStore, NODE_TYPES, RESOURCE_TYPES, RECIPES, SCIENCE_RECIPES, TECH_TREE } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';

  let {
    node,
    onStartDrag = () => {},
    onStartLink = () => {},
    onEndLink = () => {}
  } = $props();

  const colorAccents = {
    extractor: 'bg-amber-500',
    assembler: 'bg-blue-500',
    splitter: 'bg-purple-500',
    depot: 'bg-green-500',
    junction: 'bg-slate-500',
    lab: 'bg-cyan-500',
    foundry: 'bg-red-500'
  };

  const nodeConfig = $derived(NODE_TYPES[node.type] || {});
  const isJunction = $derived(node.type === 'junction');
  const isExtractor = $derived(node.type === 'extractor');
  const isAssembler = $derived(node.type === 'assembler');
  const isFoundry = $derived(node.type === 'foundry');
  const isLab = $derived(node.type === 'lab');
  const hasExtractorRecipes = $derived(isExtractor && nodeConfig.outputs?.length > 0);

  // Subscribe to game state for research info
  let gameState = $state({ research: { current: null } });
  $effect(() => {
    const unsubscribe = gameStore.subscribe(value => {
      gameState = value;
    });
    return () => unsubscribe();
  });

  // Get current research info for labs
  const currentResearch = $derived(
    gameState.research?.current ? TECH_TREE[gameState.research.current] : null
  );

  // Get recipe list for assemblers and foundries
  const recipeList = Object.entries(RECIPES);
  const scienceRecipeList = Object.entries(SCIENCE_RECIPES);
  const currentRecipe = $derived(
    node.recipe
      ? (isFoundry ? SCIENCE_RECIPES[node.recipe] : RECIPES[node.recipe])
      : null
  );

  // Get non-zero inventory items
  const inventoryItems = $derived(
    Object.entries(node.inventory || {})
      .filter(([_, amount]) => amount > 0)
      .slice(0, 4) // Show max 4 items
  );

  // Cycle to next extractor resource
  function cycleExtractorResource(e) {
    e.stopPropagation();
    if (!nodeConfig.outputs) return;

    const currentIndex = nodeConfig.outputs.indexOf(node.producing);
    const nextIndex = (currentIndex + 1) % nodeConfig.outputs.length;
    const nextResource = nodeConfig.outputs[nextIndex];

    gameStore.setNodeProducing(node.id, nextResource);
    toast.show(`Now producing: ${RESOURCE_TYPES[nextResource]?.name || nextResource}`);
  }

  // Cycle to next assembler recipe
  function cycleAssemblerRecipe(e) {
    e.stopPropagation();
    const recipeKeys = Object.keys(RECIPES);
    const currentIndex = recipeKeys.indexOf(node.recipe);
    const nextIndex = (currentIndex + 1) % recipeKeys.length;
    const nextRecipe = recipeKeys[nextIndex];

    gameStore.setNodeRecipe(node.id, nextRecipe);
    toast.show(`Recipe: ${RECIPES[nextRecipe].name}`);
  }

  // Cycle to next foundry science recipe
  function cycleFoundryRecipe(e) {
    e.stopPropagation();
    const recipeKeys = Object.keys(SCIENCE_RECIPES);
    const currentIndex = recipeKeys.indexOf(node.recipe);
    const nextIndex = (currentIndex + 1) % recipeKeys.length;
    const nextRecipe = recipeKeys[nextIndex];

    gameStore.setNodeRecipe(node.id, nextRecipe);
    toast.show(`Recipe: ${SCIENCE_RECIPES[nextRecipe].name}`);
  }

  // Format recipe inputs for display
  function formatRecipeInputs(recipe) {
    if (!recipe) return '';
    return Object.entries(recipe.inputs)
      .map(([r, amt]) => `${amt}x ${RESOURCE_TYPES[r]?.name || r}`)
      .join(' + ');
  }

  function formatRecipeOutput(recipe) {
    if (!recipe) return '';
    const [r, amt] = Object.entries(recipe.output)[0];
    return `${amt}x ${RESOURCE_TYPES[r]?.name || r}`;
  }

  function handleMouseDown(e) {
    if (e.target.classList.contains('port') || e.target.closest('button')) {
      return;
    }
    onStartDrag(node, e);
  }

  function handleDelete() {
    // Deposit inventory to global resources before deleting
    if (node.inventory) {
      Object.entries(node.inventory).forEach(([resource, amount]) => {
        if (amount > 0) {
          gameStore.addResource(resource, amount);
        }
      });
    }
    gameStore.deleteNode(node.id);
    toast.show('Module Decommissioned');
  }

  // Withdraw item from inventory to global resources
  function withdrawItem(e, resourceKey, amount) {
    e.stopPropagation();
    if (amount <= 0) return;

    gameStore.addResource(resourceKey, amount);
    const newInventory = { ...node.inventory };
    delete newInventory[resourceKey];
    gameStore.updateNodeInventory(node.id, newInventory);
    toast.show(`Withdrew ${RESOURCE_TYPES[resourceKey]?.name || resourceKey}`);
  }

  const isDepot = $derived(node.type === 'depot');
  // Labs show their own science display, so exclude science from inventory for labs
  const filteredInventoryItems = $derived(
    isLab
      ? inventoryItems.filter(([key]) => !['redScience', 'greenScience'].includes(key))
      : inventoryItems
  );
  const showInventory = $derived(!isDepot && filteredInventoryItems.length > 0);

  function handlePortMouseDown(e, portType) {
    e.stopPropagation();
    onStartLink(node.id, portType, e);
  }

  function handlePortMouseUp(e, portType) {
    e.stopPropagation();
    onEndLink(node.id, portType, e);
  }
</script>

{#if isJunction}
  <!-- Junction: Splitter node with 1 input, 2 outputs -->
  <div
    id={node.id}
    class="node absolute bg-slate-800 rounded border-2 border-slate-600 shadow-xl transition-colors hover:border-slate-400 touch-none flex items-center justify-center"
    style="left: {node.x}px; top: {node.y}px; width: 32px; height: 48px; z-index: 10; pointer-events: auto;"
    onmousedown={handleMouseDown}
    role="button"
    tabindex="0"
  >
    <!-- Splitter icon -->
    <svg class="w-4 h-6 text-slate-500" viewBox="0 0 16 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M0 12 H8 M8 12 L16 6 M8 12 L16 18" />
    </svg>

    <!-- Input port (left side, centered) -->
    <div
      class="port input-port absolute -left-2"
      style="top: 50%; transform: translateY(-50%);"
      data-node={node.id}
      data-type="input"
      onmousedown={(e) => handlePortMouseDown(e, 'input')}
      onmouseup={(e) => handlePortMouseUp(e, 'input')}
      role="button"
      tabindex="0"
    ></div>

    <!-- Output port 1 (top right) -->
    <div
      class="port output-port absolute -right-2"
      style="top: 8px;"
      data-node={node.id}
      data-type="output"
      data-port="output0"
      onmousedown={(e) => handlePortMouseDown(e, 'output')}
      onmouseup={(e) => handlePortMouseUp(e, 'output')}
      role="button"
      tabindex="0"
    ></div>

    <!-- Output port 2 (bottom right) -->
    <div
      class="port output-port absolute -right-2"
      style="bottom: 8px;"
      data-node={node.id}
      data-type="output"
      data-port="output1"
      onmousedown={(e) => handlePortMouseDown(e, 'output')}
      onmouseup={(e) => handlePortMouseUp(e, 'output')}
      role="button"
      tabindex="0"
    ></div>
  </div>
{:else}
  <!-- Regular building node -->
  <div
    id={node.id}
    class="node absolute bg-slate-900 rounded border border-slate-700 w-48 shadow-2xl transition-colors hover:border-slate-500 touch-none"
    style="left: {node.x}px; top: {node.y}px; z-index: 10; pointer-events: auto;"
    onmousedown={handleMouseDown}
    role="button"
    tabindex="0"
  >
    <div class="h-1 w-full {colorAccents[node.type]}"></div>

    <div class="p-3 relative">
      <button
        onclick={handleDelete}
        class="absolute top-2 right-2 text-slate-600 hover:text-red-500 transition"
        aria-label="Delete node"
      >
        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>

      <h3 class="font-bold text-[11px] text-slate-300 uppercase tracking-tighter">{node.title}</h3>
      <p class="text-[9px] text-slate-600 mt-1 font-mono">{node.id.toUpperCase()}</p>

      <!-- Recipe selector for extractors -->
      {#if hasExtractorRecipes && node.producing}
        <button
          onclick={cycleExtractorResource}
          class="mt-2 flex items-center gap-1.5 px-2 py-1 rounded bg-slate-800 border border-slate-600 hover:border-amber-500/50 transition text-left w-full"
          title="Click to change resource"
        >
          <div
            class="w-3 h-3 rounded-sm"
            style="background-color: {RESOURCE_TYPES[node.producing]?.color || '#666'};"
          ></div>
          <span class="text-[9px] text-slate-300 flex-1">{RESOURCE_TYPES[node.producing]?.name || node.producing}</span>
          <svg class="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M19 9l-7 7-7-7"/>
          </svg>
        </button>
      {/if}

      <!-- Recipe selector for assemblers -->
      {#if isAssembler && currentRecipe}
        <button
          onclick={cycleAssemblerRecipe}
          class="mt-2 flex flex-col gap-1 px-2 py-1.5 rounded bg-slate-800 border border-slate-600 hover:border-blue-500/50 transition text-left w-full"
          title="Click to change recipe"
        >
          <div class="flex items-center justify-between w-full">
            <span class="text-[9px] font-bold text-blue-400">{currentRecipe.name}</span>
            <svg class="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
          <div class="text-[8px] text-slate-500">
            {formatRecipeInputs(currentRecipe)} → {formatRecipeOutput(currentRecipe)}
          </div>
          <div class="text-[7px] text-slate-600">
            {(currentRecipe.craftTime / 1000).toFixed(1)}s craft time
          </div>
        </button>
        <!-- Crafting progress bar -->
        {#if node.isCrafting}
          <div class="mt-1 h-1 bg-slate-700 rounded overflow-hidden">
            <div
              class="h-full bg-blue-500 transition-all"
              style="width: {(node.craftProgress || 0) * 100}%"
            ></div>
          </div>
        {/if}
      {/if}

      <!-- Recipe selector for foundries -->
      {#if isFoundry && currentRecipe}
        <button
          onclick={cycleFoundryRecipe}
          class="mt-2 flex flex-col gap-1 px-2 py-1.5 rounded bg-slate-800 border border-slate-600 hover:border-red-500/50 transition text-left w-full"
          title="Click to change science recipe"
        >
          <div class="flex items-center justify-between w-full">
            <span class="text-[9px] font-bold text-red-400">{currentRecipe.name}</span>
            <svg class="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
          <div class="text-[8px] text-slate-500">
            {formatRecipeInputs(currentRecipe)} → {formatRecipeOutput(currentRecipe)}
          </div>
          <div class="text-[7px] text-slate-600">
            {(currentRecipe.craftTime / 1000).toFixed(1)}s craft time
          </div>
        </button>
        <!-- Crafting progress bar -->
        {#if node.isCrafting}
          <div class="mt-1 h-1 bg-slate-700 rounded overflow-hidden">
            <div
              class="h-full bg-red-500 transition-all"
              style="width: {(node.craftProgress || 0) * 100}%"
            ></div>
          </div>
        {/if}
      {/if}

      <!-- Lab display - shows what sciences it needs -->
      {#if isLab}
        {#if currentResearch}
          <div class="mt-2 p-2 rounded bg-slate-800 border border-cyan-700/50">
            <p class="text-[8px] text-cyan-400 uppercase mb-1">Consuming for:</p>
            <p class="text-[9px] font-bold text-slate-200">{currentResearch.name}</p>
            <div class="flex flex-wrap gap-1 mt-1">
              {#each Object.keys(currentResearch.cost) as scienceType}
                <div
                  class="flex items-center gap-1 px-1 py-0.5 rounded bg-slate-700"
                  title={RESOURCE_TYPES[scienceType]?.name}
                >
                  <div
                    class="w-2 h-2 rounded"
                    style="background-color: {RESOURCE_TYPES[scienceType]?.color};"
                  ></div>
                  <span class="text-[7px] text-slate-400">{node.inventory?.[scienceType] || 0}</span>
                </div>
              {/each}
            </div>
          </div>
        {:else}
          <div class="mt-2 p-2 rounded bg-slate-800 border border-slate-700">
            <p class="text-[9px] text-slate-500 text-center">No active research</p>
          </div>
        {/if}
      {/if}

      <!-- Inventory display (clickable to withdraw) -->
      {#if showInventory}
        <div class="flex flex-wrap gap-1 mt-2">
          {#each filteredInventoryItems as [resourceKey, amount]}
            <button
              onclick={(e) => withdrawItem(e, resourceKey, amount)}
              class="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-700 transition cursor-pointer"
              title="Click to withdraw {RESOURCE_TYPES[resourceKey]?.name || resourceKey} ({amount})"
            >
              <div
                class="w-2 h-2 rounded-sm"
                style="background-color: {RESOURCE_TYPES[resourceKey]?.color || '#666'};"
              ></div>
              <span class="text-[8px] font-mono text-slate-400">{amount}</span>
            </button>
          {/each}
        </div>
      {/if}
    </div>

    <div class="flex justify-between p-2 border-t border-slate-800 bg-slate-950/50">
      <div class="flex flex-col items-center gap-1">
        <div
          class="port input-port"
          data-node={node.id}
          data-type="input"
          onmousedown={(e) => handlePortMouseDown(e, 'input')}
          onmouseup={(e) => handlePortMouseUp(e, 'input')}
          role="button"
          tabindex="0"
        ></div>
        <span class="text-[7px] text-slate-600">INTAKE</span>
      </div>

      <div class="flex flex-col items-center gap-1">
        <div
          class="port output-port"
          data-node={node.id}
          data-type="output"
          onmousedown={(e) => handlePortMouseDown(e, 'output')}
          onmouseup={(e) => handlePortMouseUp(e, 'output')}
          role="button"
          tabindex="0"
        ></div>
        <span class="text-[7px] text-slate-600">OUTPUT</span>
      </div>
    </div>
  </div>
{/if}
