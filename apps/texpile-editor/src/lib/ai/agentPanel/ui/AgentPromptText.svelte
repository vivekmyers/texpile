<script lang="ts">
	import type { PromptPart } from '../promptParts';

	const { text, parts }: { text: string; parts: PromptPart[] } = $props();
</script>

{#each parts as part, i (i)}<span class={part.ink}>{part.text}</span>{:else}{text}{/each}
