import { expect, it } from 'vitest';
import { fileQuery, matchingFiles, mention, mentionedBlocks, projectFiles } from '$lib/ai/agentPanel/fileMentions';

const files = projectFiles('/paper', [
	{ name: 'refs.bib', path: '/paper/refs.bib', type: 'file' },
	{ name: 'main.aux', path: '/paper/main.aux', type: 'file' },
	{ name: 'private.tex', path: '/other/private.tex', type: 'file' },
	{
		name: 'chapters',
		path: '/paper/chapters',
		type: 'dir',
		children: [
			{ name: 'intro notes.tex', path: '/paper/chapters/intro notes.tex', type: 'file' },
			{ name: 'intro.tex', path: '/paper/chapters/intro.tex', type: 'file' }
		]
	}
]);

it('finds the mention at a collapsed caret without swallowing surrounding prose', () => {
	expect(fileQuery('see @intro then @refs', 7)).toEqual({ from: 4, to: 10, query: 'in' });
	expect(fileQuery('see @intro then @refs', 3)).toBeNull();
	for (const text of ['a@intro', 'example `@intro', '```tex\n@intro', '@intro ']) expect(fileQuery(text, text.length)).toBeNull();
});

it('offers only project files, matching directories and file names without regard to case', () => {
	expect(matchingFiles(files, '')).toEqual(['refs.bib', 'chapters/intro notes.tex', 'chapters/intro.tex']);
	expect(matchingFiles(files, 'CHAPters/IN')).toEqual(['chapters/intro notes.tex', 'chapters/intro.tex']);
	expect(matchingFiles(files, 'missing')).toEqual([]);
});

it('sends each referenced file once, excluding the open attachment, literals, unknown and outside paths', () => {
	const ref = mention('chapters/intro notes.tex');
	expect(ref).toBe('@"chapters/intro notes.tex"');
	const text = `${ref} ${ref} @refs.bib @../private.tex @nope \`@chapters/intro.tex\` me@chapters/intro.tex`;
	expect(mentionedBlocks(text, files, '/paper/refs.bib')).toEqual([
		{ type: 'resource_link', uri: 'file:///paper/chapters/intro%20notes.tex', name: 'intro notes.tex' }
	]);
});
