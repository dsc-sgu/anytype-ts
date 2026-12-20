import { afterEach, describe, expect, it, vi } from 'vitest';
import * as I from 'Interface';
import whatsNew from './index';

const render = (app: string) => {
	vi.stubGlobal('U', {
		Common: { getElectron: () => ({ version: { app } }) },
		String: { htmlSpecialChars: (s: string) => s },
	});
	vi.stubGlobal('J', { Url: { cdn: '' } });
	vi.stubGlobal('keyboard', { cmdSymbol: () => '⌘', altSymbol: () => '⌥', shiftSymbol: () => '⇧' });
	return whatsNew().map(block => 'text' in block ? block.text : block.type);
};

describe('DSC release notes', () => {
	afterEach(() => { vi.unstubAllGlobals(); });

	it('shows the bundled DSC fixes alongside the upstream release on the first page', () => {
		const blocks = render('0.58.0-dsc.2');
		const first = blocks.slice(0, blocks.indexOf(I.BlockType.Div)).join('\n');
		expect(first).toContain('Исправления DSC · 0.58.0-dsc.2');
		expect(first).toContain('<b>Enter в списках');
		expect(first).toContain('href="https://github.com/anyproto/anytype-ts/pull/2392"');
		expect(first).toContain('Global P2P');
		expect(first).not.toContain('Что изменилось в Anytype');
	});

	it.each([ '0.58.0', '0.58.0-beta.1', '0.0.1-dsc.1' ])('keeps only upstream notes for %s', version => {
		const text = render(version).join('\n');
		expect(text).toContain('Global P2P');
		expect(text).not.toContain('Исправления DSC');
	});
});
