import { describe, expect, it } from 'vitest';
import { ObjectLayout, ParticipantStatus } from 'Interface';
import { MemberResults, mergePeopleMatches } from './memberResults';

const alice = {
	id: '_participant_club_alice', spaceId: 'club', name: 'Alice', layout: ObjectLayout.Participant,
	participantStatus: ParticipantStatus.Active,
};
const card = { id: 'person', name: 'Alice', spaceId: 'club', links: [ 'meeting', alice.id ], email: 'alice@example.org' };
const guest = { id: 'guest', name: 'Alice', spaceId: 'club', links: [] };
const directory = new MemberResults([ card, guest ]);
const lookup = (id: string) => id == alice.id ? alice : null;

describe('Linked humans and participants', () => {
	it('keeps the first rank and never merges a namesake or unrelated document', () => {
		const note = { id: 'note', name: 'Meeting' };
		const result = directory.search([ card, note, alice, guest ], lookup, 'Alice');
		expect(result.map(it => it.id)).toEqual([ alice.id, note.id, guest.id ]);
		expect(result[0]).toMatchObject({ isLinkedMember: true, identity: 'alice', name: alice.name, linkedProfileId: card.id });
		expect(directory.search([ alice, card ], lookup, 'Alice')).toHaveLength(1);
		expect(result[2].linkedProfileId).toBeUndefined();
	});

	it('routes body and email-only matches to the member, including mixed-case queries', () => {
		expect(directory.search([ card ], lookup, 'book exchange')[0].id).toBe(alice.id);
		expect(directory.search([], lookup, 'ALICE@EXAMPLE.ORG')[0]).toMatchObject({ id: alice.id, linkedProfileId: card.id });
		expect(directory.search([ card ], lookup, 'alice@')).toHaveLength(1);
	});

	it('does not hide cards on ambiguous, inactive or cross-space links', () => {
		for (const extra of [ { ...card, id: 'second' }, { ...card, id: 'team', links: [ alice.id, '_participant_club_bob' ] } ]) {
			const ambiguous = new MemberResults([ card, extra ]);
			expect(ambiguous.search([ card, alice ], lookup, 'Alice')).toEqual([ card, alice ]);
			expect(ambiguous.choices([ card, alice ], [], '')).toEqual([ card, alice ]);
		};
		const other = { ...card, spaceId: 'elsewhere' };
		expect(new MemberResults([ other ]).search([ other ], lookup, 'Alice')).toEqual([ other ]);
		expect(directory.search([ card ], () => ({ ...alice, isDeleted: true }), 'Alice')).toEqual([ card ]);
		expect(directory.search([ card ], () => null, 'Alice')).toEqual([ card ]);
		expect(directory.search([], () => null, 'alice@example.org')).toEqual([]);
	});

	it('removes just the extra global people hit for the same account', () => {
		const injected = [ { isPersonMatch: true, identity: 'alice' }, { isPersonMatch: true, identity: 'bob' } ];
		expect(mergePeopleMatches(injected, directory.search([ card ], lookup, 'Alice'))).toEqual(injected.slice(1));
		expect(mergePeopleMatches(injected, [ guest ])).toEqual(injected);
	});

	it('chooses the profile for a mixed property, excluding either form when already selected', () => {
		expect(directory.choices([ alice, guest, card ], [], 'task')).toEqual([ card, guest ]);
		for (const selected of [ card.id, alice.id ]) {
			expect(directory.choices([ alice, card, guest ], [ selected ], 'task')).toEqual([ guest ]);
		};
		expect(directory.choices([ alice ], [], card.id)).toEqual([ alice ]);
	});
});
