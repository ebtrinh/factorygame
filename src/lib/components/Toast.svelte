<script>
  import { toast } from '$lib/utils/toast';

  let toastState = $state({ message: '', visible: false });

  $effect(() => {
    const unsubscribe = toast.subscribe(value => {
      toastState = value;
    });

    return () => unsubscribe();
  });
</script>

<div
  class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 font-bold px-6 py-2 rounded shadow-2xl transition-all z-[100] pointer-events-none text-xs uppercase tracking-widest"
  class:opacity-0={!toastState.visible}
  class:translate-y-10={!toastState.visible}
  class:opacity-100={toastState.visible}
  class:translate-y-0={toastState.visible}
>
  {toastState.message}
</div>
