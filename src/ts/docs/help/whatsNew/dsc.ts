import type { Block, Helpers } from './common';

// Use the same versioned notes as the GitHub release, also when offline.
const notes = import.meta.glob<string>('../../../../../docs/releases/dsc/v*.md', {
	eager: true,
	query: '?raw',
	import: 'default',
});

export const dscFixes = (h: Helpers, version: string): Block[] => {
	const base = version?.match(/^(\d+\.\d+\.\d+)-dsc\.[1-9]\d*$/)?.[1];
	if (!base) {
		return [];
	};

	const markdown = notes[`../../../../../docs/releases/dsc/v${base}.md`];
	const section = markdown?.split(/^## Что дополнительно исправлено в DSC\r?$/m)[1]?.split(/^## /m)[0];
	const bullets = section?.match(/^- .+/gm) || [];
	if (!bullets.length) {
		return [];
	};

	return [
		h.h2(`Исправления DSC · ${version}`),
		...bullets.map(line => {
			const text = U.String.htmlSpecialChars(line.slice(2))
				.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
				.replace(/\[([^\]]+)\]\((https:\/\/github\.com\/[\w./-]+)\)/g, (_, label, url) => h.link(url, label));
			return h.bullet(text);
		}),
	];
};
