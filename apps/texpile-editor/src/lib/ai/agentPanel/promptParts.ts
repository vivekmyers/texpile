import type { AgentCommand } from './agentPanel.types';
import { runsCommand } from './slashMatch';

export type PromptPart = { text: string; ink: string };

// Match code before the syntax inside it. An unfinished fence lasts to the end of the draft.
const syntax = /```[\s\S]*?(?:```|$)|`[^`\n]+`|https?:\/\/[^\s<>`]+|(?<!\S)@(?:"(?:\\.|[^"\\\n])+"|[^\s"`]+)|\\[a-zA-Z@]+\*?/g;

/** Empty means ordinary textarea ink. Keep large pastes and pathological numbers of spans off the editing path. */
export function promptParts(text: string, commands: AgentCommand[]): PromptPart[] {
	if (text.length > 50_000) return [];
	const parts: PromptPart[] = [];
	let at = 0;
	let prose = '';
	if (runsCommand(text, commands)) {
		at = text.search(/\s|$/);
		parts.push({ text: text.slice(0, at), ink: 'text-primary-ink' });
		prose = 'text-secondary-ink';
	}
	for (const match of text.matchAll(syntax)) {
		if (match.index < at) continue;
		if (parts.length >= 1000) return [];
		if (match.index > at) parts.push({ text: text.slice(at, match.index), ink: prose });
		const token = match[0];
		const ink = token.startsWith('`') ? 'text-success-ink' : token.startsWith('\\') ? 'text-tertiary-ink' : 'text-primary-ink';
		parts.push({ text: token, ink });
		at = match.index + token.length;
	}
	if (at && at < text.length) parts.push({ text: text.slice(at), ink: prose });
	return parts;
}
