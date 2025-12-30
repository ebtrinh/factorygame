<script>
  import { gameStore } from '$lib/stores/gameStore';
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
    splitter: 'bg-purple-500'
  };

  function handleMouseDown(e) {
    if (e.target.classList.contains('port') || e.target.closest('button')) {
      return;
    }
    onStartDrag(node, e);
  }

  function handleDelete() {
    gameStore.deleteNode(node.id);
    toast.show('Module Decommissioned');
  }

  function handlePortMouseDown(e, portType) {
    e.stopPropagation();
    onStartLink(node.id, portType, e);
  }

  function handlePortMouseUp(e, portType) {
    e.stopPropagation();
    onEndLink(node.id, portType, e);
  }
</script>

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
