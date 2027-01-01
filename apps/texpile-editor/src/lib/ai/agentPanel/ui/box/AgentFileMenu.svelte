<script lang="ts">
	import FileIcon from '$lib/filetree/FileIcon.svelte';
	import { menuItemClass, menuPanelClass } from '$lib/menus/menuStyles';

	const { id, paths, picked, onPick }: { id: string; paths: string[]; picked: number; onPick: (path: string) => void } = $props();
	let list: HTMLDivElement;

	$effect(() => {
		list.children[picked]?.scrollIntoView({ block: 'nearest' });
	});
</script>

<div {id} bind:this={list} class="{menuPanelClass} absolute right-0 bottom-full left-0 z-20 mb-1 max-h-64 overflow-y-auto" role="listbox">
	{#each paths as path, i (path)}
		{@const slash = path.lastIndexOf('/')}
		{@const name = path.slice(slash + 1)}
		<div
			id="{id}-{i}"
			class={menuItemClass}
			role="option"
			tabindex="-1"
			aria-label={path}
			aria-selected={i === picked}
			data-highlighted={i === picked ? '' : undefined}
			onmousedown={(event) => {
				if (event.button !== 0) return;
				event.preventDefault();
				onPick(path);
			}}
		>
			<FileIcon {name} class="size-4 shrink-0" />
			<span class="truncate">{name}</span>
			{#if slash >= 0}<span class="text-muted ml-auto truncate text-xs">{path.slice(0, slash)}</span>{/if}
		</div>
	{/each}
</div>
