<script>
  import { NODE_TYPES, RESOURCE_TYPES, TECH_TREE, gameStore } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';

  let gameState = $state({ resources: {} });
  let activeTab = $state('modules');

  $effect(() => {
    const unsubscribe = gameStore.subscribe(value => {
      gameState = value;
    });
    return () => unsubscribe();
  });

  const modules = [
    { type: 'extractor', ...NODE_TYPES.extractor },
    { type: 'assembler', ...NODE_TYPES.assembler },
    { type: 'foundry', ...NODE_TYPES.foundry },
    { type: 'splitter', ...NODE_TYPES.splitter },
    { type: 'depot', ...NODE_TYPES.depot },
    { type: 'lab', ...NODE_TYPES.lab },
    { type: 'junction', ...NODE_TYPES.junction }
  ];

  const colorClasses = {
    amber: {
      bg: 'bg-amber-600',
      border: 'hover:border-amber-500/50'
    },
    blue: {
      bg: 'bg-blue-600',
      border: 'hover:border-blue-500/50'
    },
    purple: {
      bg: 'bg-purple-600',
      border: 'hover:border-purple-500/50'
    },
    green: {
      bg: 'bg-green-600',
      border: 'hover:border-green-500/50'
    },
    slate: {
      bg: 'bg-slate-600',
      border: 'hover:border-slate-500/50'
    },
    cyan: {
      bg: 'bg-cyan-600',
      border: 'hover:border-cyan-500/50'
    },
    red: {
      bg: 'bg-red-600',
      border: 'hover:border-red-500/50'
    }
  };

  const icons = {
    extractor: '<path d="M13 10V3L4 14h7v7l9-11h-7z"/>',
    assembler: '<path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>',
    splitter: '<path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>',
    depot: '<path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>',
    junction: '<circle cx="12" cy="12" r="3"/><path d="M12 5v4m0 6v4m-7-7h4m6 0h4"/>',
    lab: '<path d="M9 3v2m6-2v2M9 19v2m6-2v2M3 9h2m14 0h2M3 15h2m14 0h2m-9-3a3 3 0 100-6 3 3 0 000 6zm0 0v6"/>',
    foundry: '<path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>'
  };

  function handleDragStart(e, type) {
    e.dataTransfer.setData('nodeType', type);
    e.dataTransfer.effectAllowed = 'copy';
  }

  // Format building cost for display
  function formatCost(cost) {
    if (!cost || Object.keys(cost).length === 0) return 'Free';
    return Object.entries(cost)
      .map(([r, amt]) => `${amt} ${RESOURCE_TYPES[r]?.name || r}`)
      .join(', ');
  }

  // Check if player can afford a building
  function canAfford(cost) {
    if (!cost) return true;
    // If building costs are disabled, everything is affordable
    if (!gameState.settings?.buildingCostsEnabled) return true;
    return Object.entries(cost).every(
      ([resource, amount]) => (gameState.resources?.[resource] || 0) >= amount
    );
  }

  const buildingCostsEnabled = $derived(gameState.settings?.buildingCostsEnabled ?? true);

  // Get available researches (prerequisites met)
  const availableResearch = $derived(
    Object.entries(TECH_TREE)
      .filter(([id, tech]) => {
        // Not already completed
        if (gameState.research?.completed?.includes(id)) return false;
        // Prerequisites met
        return tech.requires.every(req => gameState.research?.completed?.includes(req));
      })
  );

  // Get research progress as percentage
  function getResearchProgress(techId) {
    const tech = TECH_TREE[techId];
    if (!tech) return 0;
    const progress = gameState.research?.progress?.[techId] || {};
    const totalNeeded = Object.values(tech.cost).reduce((a, b) => a + b, 0);
    const totalProgress = Object.entries(tech.cost).reduce(
      (sum, [res, needed]) => sum + Math.min(progress[res] || 0, needed), 0
    );
    return totalNeeded > 0 ? (totalProgress / totalNeeded) * 100 : 0;
  }

  // Format research cost
  function formatResearchCost(cost) {
    return Object.entries(cost)
      .map(([r, amt]) => `${amt} ${RESOURCE_TYPES[r]?.name || r}`)
      .join(', ');
  }

  // Start research
  function startResearch(techId) {
    gameStore.setCurrentResearch(techId);
    toast.show(`Researching: ${TECH_TREE[techId].name}`);
  }
</script>

<aside class="w-72 bg-slate-900 border-r border-slate-700 p-4 flex flex-col gap-4 z-40">
  <!-- Tab buttons -->
  <div class="flex gap-1 bg-slate-800 p-1 rounded">
    <button
      onclick={() => activeTab = 'modules'}
      class="flex-1 px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded transition {activeTab === 'modules' ? 'bg-amber-600 text-slate-900' : 'text-slate-400 hover:text-slate-200'}"
    >
      Build
    </button>
    <button
      onclick={() => activeTab = 'resources'}
      class="flex-1 px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded transition {activeTab === 'resources' ? 'bg-green-600 text-slate-900' : 'text-slate-400 hover:text-slate-200'}"
    >
      Items
    </button>
    <button
      onclick={() => activeTab = 'research'}
      class="flex-1 px-2 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded transition {activeTab === 'research' ? 'bg-cyan-600 text-slate-900' : 'text-slate-400 hover:text-slate-200'}"
    >
      Research
    </button>
  </div>

  <!-- Modules Tab -->
  {#if activeTab === 'modules'}
    <div class="flex-1 overflow-y-auto">
      <h2 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <span class="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
        Available Modules
      </h2>

      <div class="space-y-2">
        {#each modules as module}
          {@const affordable = canAfford(module.cost)}
          <div
            draggable={affordable}
            ondragstart={(e) => handleDragStart(e, module.type)}
            class="group flex items-center gap-3 p-2.5 rounded border border-slate-700 bg-slate-800/50 {affordable ? 'cursor-move' : 'cursor-not-allowed opacity-60'} {colorClasses[module.color].border} hover:bg-slate-800 transition {module.isBuilding === false ? 'scale-95' : ''}"
          >
            <div class="{colorClasses[module.color].bg} {module.isBuilding === false ? 'p-1.5' : 'p-2'} rounded text-slate-900">
              <svg class="{module.isBuilding === false ? 'w-4 h-4' : 'w-5 h-5'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {@html icons[module.icon]}
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-xs font-bold text-slate-200 uppercase tracking-tight">{module.title}</p>
              <p class="text-[9px] text-slate-500 leading-none mt-1">{module.description}</p>
              <p class="text-[8px] mt-1 {affordable ? 'text-green-500' : 'text-red-400'} truncate">
                {buildingCostsEnabled ? formatCost(module.cost) : 'FREE'}
              </p>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Resources Tab -->
  {#if activeTab === 'resources'}
    <div class="flex-1 overflow-y-auto">
      <h2 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
        Global Storage
      </h2>

      <div class="space-y-2">
        {#each Object.entries(RESOURCE_TYPES) as [key, resource]}
          <div class="flex items-center justify-between p-2.5 rounded border border-slate-700 bg-slate-800/50">
            <div class="flex items-center gap-2">
              <div
                class="w-4 h-4 rounded"
                style="background-color: {resource.color};"
              ></div>
              <span class="text-xs text-slate-300">{resource.name}</span>
            </div>
            <span class="text-xs font-mono text-amber-400">{gameState.resources?.[key] || 0}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Research Tab -->
  {#if activeTab === 'research'}
    <div class="flex-1 overflow-y-auto">
      <!-- Current Research -->
      {#if gameState.research?.current}
        {@const currentTech = TECH_TREE[gameState.research.current]}
        <div class="mb-4 p-3 rounded border border-cyan-700 bg-cyan-950/30">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] font-bold text-cyan-400 uppercase">Researching</span>
            <button
              onclick={() => gameStore.setCurrentResearch(null)}
              class="text-[8px] text-slate-500 hover:text-red-400"
            >Cancel</button>
          </div>
          <p class="text-xs font-bold text-slate-200">{currentTech.name}</p>
          <p class="text-[9px] text-slate-500 mb-2">{currentTech.description}</p>
          <div class="h-2 bg-slate-700 rounded overflow-hidden">
            <div
              class="h-full bg-cyan-500 transition-all"
              style="width: {getResearchProgress(gameState.research.current)}%"
            ></div>
          </div>
          <div class="mt-2 text-[8px] text-slate-500">
            {#each Object.entries(currentTech.cost) as [res, needed]}
              {@const current = gameState.research?.progress?.[gameState.research.current]?.[res] || 0}
              <span class="mr-2" style="color: {RESOURCE_TYPES[res]?.color}">
                {Math.min(current, needed)}/{needed} {RESOURCE_TYPES[res]?.name}
              </span>
            {/each}
          </div>
        </div>
      {/if}

      <h2 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <span class="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></span>
        Available Research
      </h2>

      <div class="space-y-2">
        {#each availableResearch as [id, tech]}
          <button
            onclick={() => startResearch(id)}
            disabled={gameState.research?.current !== null}
            class="w-full text-left p-2.5 rounded border border-slate-700 bg-slate-800/50 hover:border-cyan-500/50 transition {gameState.research?.current ? 'opacity-50 cursor-not-allowed' : ''}"
          >
            <p class="text-xs font-bold text-slate-200">{tech.name}</p>
            <p class="text-[9px] text-slate-500">{tech.description}</p>
            <p class="text-[8px] text-cyan-400 mt-1">{formatResearchCost(tech.cost)}</p>
          </button>
        {/each}
        {#if availableResearch.length === 0}
          <p class="text-[10px] text-slate-600 text-center py-4">
            {gameState.research?.completed?.length > 0 ? 'All research complete!' : 'No research available'}
          </p>
        {/if}
      </div>

      <!-- Completed Research -->
      {#if gameState.research?.completed?.length > 0}
        <h2 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-4 mb-2">
          Completed ({gameState.research.completed.length})
        </h2>
        <div class="space-y-1">
          {#each gameState.research.completed as techId}
            <div class="text-[9px] text-green-400 flex items-center gap-1">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7"/>
              </svg>
              {TECH_TREE[techId]?.name}
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <div class="border-t border-slate-800 pt-3">
    <!-- Building costs toggle -->
    <button
      onclick={() => gameStore.toggleBuildingCosts()}
      class="w-full flex items-center justify-between p-2 mb-2 rounded border transition {buildingCostsEnabled ? 'border-amber-600 bg-amber-950/30' : 'border-slate-700 bg-slate-800/50'}"
    >
      <span class="text-[10px] text-slate-300">Building Costs</span>
      <div class="w-8 h-4 rounded-full transition {buildingCostsEnabled ? 'bg-amber-600' : 'bg-slate-600'}">
        <div class="w-3 h-3 rounded-full bg-white mt-0.5 transition-all {buildingCostsEnabled ? 'ml-4.5' : 'ml-0.5'}" style="margin-left: {buildingCostsEnabled ? '17px' : '2px'}"></div>
      </div>
    </button>

    <div class="flex flex-col gap-1.5 text-[10px] text-slate-500 uppercase tracking-tighter">
      <div class="flex justify-between"><span>Nav: Right-Click Drag</span></div>
      <div class="flex justify-between"><span>Zoom: Mouse Wheel</span></div>
      <div class="flex justify-between text-red-400"><span>Cut Belt: Click Line</span></div>
    </div>
  </div>
</aside>
