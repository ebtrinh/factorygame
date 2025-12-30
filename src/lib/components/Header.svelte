<script>
  import { get } from 'svelte/store';
  import { gameStore } from '$lib/stores/gameStore';
  import { toast } from '$lib/utils/toast';

  let { viewport } = $props();

  function clearCanvas() {
    gameStore.clear();
    toast.show('Factory Purged');
  }

  function exportJSON() {
    const state = get(gameStore);
    const data = gameStore.exportData(state);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blueprint.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.show('Blueprint Saved');
  }

  let zoomPercent = $derived(Math.round(viewport.scale * 100));
</script>

<header class="bg-slate-900 border-b border-slate-700 px-6 py-3 flex justify-between items-center z-50 shadow-2xl">
  <div class="flex items-center gap-3">
    <div class="bg-amber-500 p-2 rounded shadow-[0_0_15px_rgba(245,158,11,0.4)]">
      <svg class="w-6 h-6 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
      </svg>
    </div>
    <div>
      <h1 class="text-xl font-black text-amber-500 tracking-tighter uppercase italic">Automata Forge</h1>
      <p class="text-[10px] text-slate-500 uppercase tracking-[0.2em]">Factory OS v4.2 // Sector 7G</p>
    </div>
  </div>

  <div class="flex gap-4 items-center">
    <div class="flex items-center gap-2 bg-slate-800 px-3 py-1 rounded border border-slate-700">
      <span class="text-[10px] text-slate-500 uppercase">Zoom</span>
      <span class="text-xs font-bold text-amber-500 min-w-[40px]">{zoomPercent}%</span>
    </div>
    <div class="h-6 w-px bg-slate-700"></div>
    <button
      onclick={clearCanvas}
      class="px-4 py-2 text-xs font-bold text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-900/50 rounded uppercase transition bg-slate-800/50"
    >
      Scrap Factory
    </button>
    <button
      onclick={exportJSON}
      class="px-4 py-2 text-xs font-bold bg-amber-600 text-slate-900 hover:bg-amber-500 rounded shadow-[0_0_10px_rgba(245,158,11,0.3)] uppercase transition"
    >
      Save Blueprint
    </button>
  </div>
</header>
