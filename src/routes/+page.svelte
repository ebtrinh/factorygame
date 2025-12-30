<script>
  import { gameStore } from '$lib/stores/gameStore';
  import Header from '$lib/components/Header.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import GameCanvas from '$lib/components/GameCanvas.svelte';
  import Toast from '$lib/components/Toast.svelte';

  let gameState = $state({ nodes: [], connections: [], viewport: { scale: 1, panX: 0, panY: 0 } });

  $effect(() => {
    const unsubscribe = gameStore.subscribe(value => {
      gameState = value;
    });
    return () => unsubscribe();
  });
</script>

<div class="h-screen w-screen flex flex-col font-mono text-slate-200">
  <Header viewport={gameState.viewport} />

  <div class="flex flex-1 overflow-hidden relative">
    <Sidebar />
    <GameCanvas />
  </div>

  <Toast />
</div>
