<script>
  import { NODE_TYPES } from '$lib/stores/gameStore';

  const modules = [
    { type: 'extractor', ...NODE_TYPES.extractor },
    { type: 'assembler', ...NODE_TYPES.assembler },
    { type: 'splitter', ...NODE_TYPES.splitter }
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
    }
  };

  const icons = {
    extractor: '<path d="M13 10V3L4 14h7v7l9-11h-7z"/>',
    assembler: '<path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>',
    splitter: '<path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>'
  };

  function handleDragStart(e, type) {
    e.dataTransfer.setData('nodeType', type);
    e.dataTransfer.effectAllowed = 'copy';
  }
</script>

<aside class="w-72 bg-slate-900 border-r border-slate-700 p-4 flex flex-col gap-6 z-40">
  <div>
    <h2 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
      <span class="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
      Available Modules
    </h2>

    <div class="space-y-3">
      {#each modules as module}
        <div
          draggable="true"
          ondragstart={(e) => handleDragStart(e, module.type)}
          class="group flex items-center gap-3 p-3 rounded border border-slate-700 bg-slate-800/50 cursor-move {colorClasses[module.color].border} hover:bg-slate-800 transition"
        >
          <div class="{colorClasses[module.color].bg} p-2 rounded text-slate-900">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {@html icons[module.icon]}
            </svg>
          </div>
          <div>
            <p class="text-xs font-bold text-slate-200 uppercase tracking-tight">{module.title}</p>
            <p class="text-[9px] text-slate-500 leading-none mt-1">{module.description}</p>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <div class="mt-auto border-t border-slate-800 pt-4">
    <div class="flex flex-col gap-2 text-[10px] text-slate-500 uppercase tracking-tighter">
      <div class="flex justify-between"><span>Nav: Right-Click Drag</span></div>
      <div class="flex justify-between"><span>Zoom: Mouse Wheel</span></div>
      <div class="flex justify-between text-red-400"><span>Cut Belt: Click Line</span></div>
    </div>
  </div>
</aside>
