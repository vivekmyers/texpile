import { isBuildArtifact } from '$lib/workspace/buildArtifacts';
import { relativeInside, samePath, type TreeEntry } from '$lib/workspace/fileSystem';
import { attachedBlocks } from './attach/attached';

/** Only paths from the current project tree can become resource links. Never open a path supplied by the prompt. */
export function projectFiles(root: string | null, tree: TreeEntry[]): Map<string, string> {
	const files = new Map<string, string>();
	if (!root) return files;
	function walk(entries: TreeEntry[], dir: string) {
		for (const entry of entries) {
			if (entry.type === 'dir') {
				if (entry.children) walk(entry.children, dir);
			} else {
				const path = relativeInside(dir, entry.path);
				if (path && !isBuildArtifact(path)) files.set(path, entry.path);
			}
		}
	}
	walk(tree, root);
	return files;
}

// A mention starts at a word boundary, not inside an email address. Skip literal examples in code.
const tokens = /```[\s\S]*?(?:```|$)|`[^`\n]*(?:`|$)|(?<!\S)@(?:"(?:\\.|[^"\\\n])*"|[^\s"`]*)/g;

export function fileQuery(text: string, caret: number) {
	if (caret < 1 || !text.includes('@')) return null;
	for (const match of text.matchAll(tokens)) {
		const from = match.index;
		if (from >= caret) break;
		const to = from + match[0].length;
		if (caret <= to && match[0].startsWith('@') && !match[0].startsWith('@"')) {
			return { from, to, query: text.slice(from + 1, caret) };
		}
	}
	return null;
}

export function matchingFiles(files: Map<string, string>, query: string): string[] {
	const needle = query.toLowerCase();
	const starts: string[] = [];
	const contains: string[] = [];
	for (const path of files.keys()) {
		const lower = path.toLowerCase();
		if (lower.slice(lower.lastIndexOf('/') + 1).startsWith(needle)) starts.push(path);
		else if (contains.length < 8 && lower.includes(needle)) contains.push(path);
		if (starts.length === 8) break;
	}
	return [...starts, ...contains].slice(0, 8);
}

export function mention(path: string): string {
	return '@' + (/[\s"`\\]/.test(path) ? JSON.stringify(path) : path);
}

/** The text keeps the relative paths, even when an agent only accepts text. Send each additional file once. */
export function mentionedBlocks(text: string, files: Map<string, string>, attached: string | undefined): unknown[] {
	const seen = new Set<string>();
	const blocks: unknown[] = [];
	for (const [token] of text.matchAll(tokens)) {
		if (!token.startsWith('@')) continue;
		let name = token.slice(1);
		if (name.startsWith('"')) {
			try {
				name = JSON.parse(name);
			} catch {
				continue;
			}
		}
		const path = files.get(name);
		if (!path || seen.has(path) || (attached && samePath(path, attached))) continue;
		seen.add(path);
		blocks.push(...attachedBlocks({ path, lines: null }));
	}
	return blocks;
}
