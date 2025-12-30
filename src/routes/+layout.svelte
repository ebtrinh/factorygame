<script>
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<title>Automata Forge - Factory Manager</title>
</svelte:head>

{@render children()}
