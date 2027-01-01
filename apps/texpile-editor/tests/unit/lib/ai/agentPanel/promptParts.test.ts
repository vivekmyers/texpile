import { expect, it } from 'vitest';
import { promptParts } from '$lib/ai/agentPanel/promptParts';
import { renderMarkdown } from '$lib/ai/agentPanel/agentMarkdown';

const commands = [{ name: 'review', description: 'Review changes', hint: null }];

it('distinguishes a real command from a path, keeping the argument and every whitespace character', () => {
	const text = '/review  this\n\t@"a chapter.tex" and `@literal`\n';
	const parts = promptParts(text, commands);
	expect(parts.map((p) => p.text)).toEqual(['/review', '  this\n\t', '@"a chapter.tex"', ' and ', '`@literal`', '\n']);
	expect(parts[0].ink).not.toBe(parts[1].ink);
	expect(promptParts('/review/notes', commands)).toEqual([]);
	expect(promptParts('email me@example.org about /review', commands)).toEqual([]);
});

it('keeps code opaque and leaves large pastes in the native field', () => {
	const text = 'See https://example.org and \\ref{a}\n```tex\n\\input{a}\n@note';
	const parts = promptParts(text, commands);
	expect(parts.filter((p) => p.ink).map((p) => p.text)).toEqual(['https://example.org', '\\ref', '```tex\n\\input{a}\n@note']);
	expect(promptParts('`x`'.repeat(20000), commands)).toEqual([]);
});

it('escapes markup and keeps commented commands out of the TeX command color in replies', () => {
	const html = renderMarkdown('```latex\n\\section{<b>} % \\input{a}\n```');
	expect(html).toContain('>\\section</span>{&lt;b&gt;}');
	expect(html).toContain('>% \\input{a}</span>');
	expect(renderMarkdown('```txt\n\\section{<b>}\n```')).toContain('\\section{&lt;b&gt;}');
});
