import { describe, expect, it } from 'vitest';
import { FilterCondition } from 'Interface';
import { memberHeaderRows, memberProfileFilters, memberProfileId, memberProfileView, profileImage } from './memberProfile';

const alice = '_participant_club_alice';
const bob = '_participant_club_bob';
const person = { id: 'person', links: [ alice, 'some-project' ] };

describe('Space member profile', () => {
	it('queries by type and member id, excluding inactive and hidden pages', () => {
		const filters = memberProfileFilters('profile-type', alice);
		expect(filters).toContainEqual({ relationKey: 'type', condition: FilterCondition.In, value: [ 'profile-type' ] });
		expect(filters).toContainEqual({ relationKey: 'links', condition: FilterCondition.In, value: [ alice ] });
		for (const relationKey of [ 'isArchived', 'isDeleted', 'isHidden', 'isHiddenDiscovery' ]) {
			expect(filters).toContainEqual({ relationKey, condition: FilterCondition.NotEqual, value: true });
		};
	});

	it('does not pick a person by name or by an ambiguous outgoing link', () => {
		expect(memberProfileId([ person ], alice)).toBe('person');
		expect(memberProfileId([], alice)).toBe('');
		expect(memberProfileId([ person ], bob)).toBe('');
		expect(memberProfileId([ person, { ...person, id: 'second' } ], alice)).toBe('');
		expect(memberProfileId([ { ...person, links: [ alice, bob ] } ], alice)).toBe('');
		expect(memberProfileId([ { id: 'person' } ], alice)).toBe('');
	});

	it('uses the member photo only while the linked person has no photo', () => {
		const member = { isActive: true, iconImage: 'account-image' };
		const resolve = (id: string) => id == alice ? member : null;
		const profile = { ...person, spaceId: 'club', iconImage: '' };
		expect(profileImage(profile, 'club', resolve)).toBe('account-image');
		expect(profile.iconImage).toBe('');
		expect(profileImage({ ...profile, iconImage: 'personal' }, 'club', resolve)).toBe('personal');
		member.iconImage = 'new-image';
		expect(profileImage(profile, 'club', resolve)).toBe('new-image');
	});

	it('keeps the initial for guests, ambiguous links and unavailable avatars', () => {
		const resolve = () => ({ isActive: true, iconImage: 'unrelated' });
		expect(profileImage({}, 'club', resolve)).toBe('');
		expect(profileImage({ links: [ alice, bob ] }, 'club', resolve)).toBe('');
		expect(profileImage(person, 'other', resolve)).toBe('');
		expect(profileImage(person, 'club', () => null)).toBe('');
		expect(profileImage(person, 'club', () => ({ ...resolve(), isDeleted: true }))).toBe('');
		expect(profileImage(person, 'club', () => ({ ...resolve(), isActive: false }))).toBe('');
	});

	it('keeps the preview separate from the original editor and preserves nested content', () => {
		const view = {
			rootId: 'person',
			blocks: [ { id: 'person', childrenIds: [ 'header', 'list' ] }, { id: 'list', childrenIds: [ 'note' ] }, { id: 'note' } ],
			details: [ { id: 'person', details: { id: 'person', name: 'Card', email: 'alice@example.org', isReadonly: false } }, { id: 'project', details: { id: 'project' } } ],
		};
		const preview = memberProfileView(view, 'person', 'preview');
		expect(preview.rootId).toBe('preview');
		expect(preview.blocks[0]).toEqual({ id: 'preview', childrenIds: [ 'header', 'list' ] });
		expect(preview.blocks.slice(1)).toEqual(view.blocks.slice(1));
		expect(preview.details[0].details).toMatchObject({ id: 'preview', email: 'alice@example.org', isReadonly: true });
		expect(preview.details[1]).toEqual(view.details[1]);
		expect(view.blocks[0].id).toBe('person');
		expect(view.details[0].details.isReadonly).toBe(false);
	});

	it('skips a missing or archived document even after a successful search', () => {
		expect(memberProfileView(null, 'person', 'preview')).toBeNull();
		const view = { blocks: [ person ], details: [ { id: 'person', details: { isArchived: true } } ] };
		expect(memberProfileView(view, 'person', 'preview')).toBeNull();
	});
});


describe('Space member header', () => {
	const fields = (...keys: string[]) => keys.map(relationKey => ({ relationKey }));
	const member = { type: 'participant', identity: 'alice', team: 'Club' };
	const card = { type: 'profile', identity: 'other', description: 'bio', backlinks: [ 'link' ], team: 'Other', email: 'a@example.org', phone: '123', rank: 0, enabled: false };

	it('shows member fields first, followed only by selected card fields in configured order', () => {
		const rows = memberHeaderRows(fields('type', 'identity'), member, fields('phone', 'team'), card);
		expect(rows.map(row => [ row.relation.relationKey, row.fromCard ])).toEqual([
			[ 'type', false ], [ 'identity', false ], [ 'phone', true ], [ 'team', true ],
		]);
	});

	it('keeps member values, ignores system duplicates and uses the card for empty fields', () => {
		const rows = memberHeaderRows(fields('team', 'email'), member,
			fields('identity', 'type', 'team', 'backlinks', 'description', 'email', 'email'), card);
		expect(rows).toEqual([
			{ relation: { relationKey: 'team' }, fromCard: false },
			{ relation: { relationKey: 'email' }, fromCard: true },
		]);
	});

	it('skips missing and blank values but not zero or false', () => {
		const rows = memberHeaderRows([], {}, fields('absent', 'text', 'objects', 'rank', 'enabled'), { ...card, text: '  ', objects: [] });
		expect(rows.map(row => row.relation.relationKey)).toEqual([ 'rank', 'enabled' ]);
	});
});
