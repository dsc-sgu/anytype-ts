import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./object', () => ({ default: {} }));
vi.mock('./aiProvider', () => ({ default: {} }));
vi.mock('Lib/membership', () => ({ membership: {} }));
vi.mock('Lib/powerState', () => ({ powerState: {} }));

vi.hoisted(() => {
	vi.stubGlobal('J', { Constant: { typeKey: {}, blockId: { virtualLast: 'virtual' } } });
});

import * as I from 'Interface';
import * as M from 'Model';
import Data from './data';

describe('blockSetText before Enter', () => {
	const send = vi.fn();
	let block: M.Block;

	beforeEach(() => {
		send.mockReset();
		block = new M.Block({
			id: 'item', type: I.BlockType.Text, childrenIds: [], fields: {},
			content: { style: I.TextStyle.Bulleted, text: 'тест', marks: [] },
		});
		vi.stubGlobal('S', { Block: {
			getLeaf: () => block,
			updateContent: (_root, _id, content) => Object.assign(block.content, content),
		} });
		vi.stubGlobal('U', { Common: { compareJSON: (a, b) => JSON.stringify(a) === JSON.stringify(b) } });
		vi.stubGlobal('C', { BlockTextSetText: send });
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	it('sends the restored last character before splitting at the end of the line', () => {
		const split = vi.fn();
		Data.blockSetText('page', 'item', 'тес', [], false);
		Data.blockSetText('page', 'item', 'тест', [], true, split);

		expect(send.mock.calls.map(call => call[2])).toEqual([ 'тес', 'тест' ]);
		expect(split).not.toHaveBeenCalled();
		send.mock.calls[1][5]({ error: { code: 0 } });
		expect(split).toHaveBeenCalledOnce();

		Data.blockSetText('page', 'item', 'тест', [], true);
		expect(send).toHaveBeenCalledTimes(2);
	});

	it('does not clear a newer edit when a previous restore completes', () => {
		Data.blockSetText('page', 'item', 'тес', [], false);
		Data.blockSetText('page', 'item', 'тест', [], false);
		Data.blockSetText('page', 'item', 'те', [], false);
		send.mock.calls[1][5]({ error: { code: 0 } });
		Data.blockSetText('page', 'item', 'тест', [], true);
		expect(send.mock.calls.map(call => call[2])).toEqual([ 'тес', 'тест', 'те', 'тест' ]);
	});

	it('does not re-send an incoming peer edit on blur after a debounced save', () => {
		Data.blockSetText('page', 'item', 'тес', [], false);
		block.content.text = 'новый текст';
		Data.blockSetText('page', 'item', 'новый текст', [], true);
		expect(send).toHaveBeenCalledOnce();
	});

	it('does not write unchanged text on focus changes', () => {
		const done = vi.fn();
		Data.blockSetText('page', 'item', 'тест', [], true, done);
		expect(send).not.toHaveBeenCalled();
		expect(done).toHaveBeenCalledOnce();
	});
});
