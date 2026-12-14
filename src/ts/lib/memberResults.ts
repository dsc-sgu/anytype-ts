import * as I from 'Interface';

interface Profile {
	id: string;
	spaceId: string;
	links?: string[];
	email?: string;
};

// A snapshot for one open search or picker. Pair only genuine 1:1 links,
// never two hits with the same name. Ambiguity is checked outside the
// current result page, including links from multi-member profiles.
export class MemberResults {

	private profiles = new Map<string, Profile>();
	private members = new Map<string, string>();

	constructor (profiles: Profile[]) {
		const claims = new Map<string, Profile>();
		for (const profile of profiles) {
			const links = (profile.links || []).filter(id => id.startsWith('_participant_'));
			for (const id of links) {
				if (!profile.spaceId || !id.startsWith(`_participant_${profile.spaceId.replace('.', '_')}_`)) {
					continue;
				};
				claims.set(id, (links.length == 1) && !claims.has(id) ? profile : null);
			};
		};
		claims.forEach((profile, id) => {
			if (profile) {
				this.profiles.set(id, profile);
				this.members.set(profile.id, id);
			};
		});
	};

	// Keep the first result's rank, but use the member's title, avatar and
	// route even for a match found only inside the linked document.
	search (items: any[], resolve: (id: string) => any, filter: string): any[] {
		const seen = new Set<string>();
		const rows: any[] = [];
		const append = (item: any, emailOnly = false) => {
			const id = this.members.get(item.id) || item.id;
			const profile = this.profiles.get(id);
			const member = profile && resolve(id);
			if (!member || member.isDeleted || (member.participantStatus != I.ParticipantStatus.Active) || (member.spaceId != profile.spaceId)) {
				// A synthetic email hit has no display details of its own.
				if (!emailOnly) {
					rows.push(item);
				};
				return;
			};
			if (!seen.has(id)) {
				seen.add(id);
				rows.push({ ...member, id, identity: id.split('_').pop(), layout: I.ObjectLayout.Participant, metaList: [], isLinkedMember: true, linkedProfileId: profile.id });
			};
		};
		items.forEach(it => append(it));
		// Email is a property, not necessarily in the block full-text index.
		const email = filter.trim().toLowerCase();
		if (email.includes('@')) {
			this.profiles.forEach(profile => {
				if (profile.email?.toLowerCase().includes(email)) {
					append(profile, true);
				};
			});
		};
		return rows;
	};

	// When the property admits both types, prefer a Person reference for
	// calendar interoperability. Never rewrite an already stored selection.
	choices (items: any[], selected: string[], ownerId: string): any[] {
		const seen = new Set(selected.map(id => this.profiles.get(id)?.id || id));
		const rows: any[] = [];
		for (const item of items) {
			const person = this.profiles.get(item.id);
			const row = person && (person.id != ownerId) ? person : item;
			if (!seen.has(row.id)) {
				seen.add(row.id);
				rows.push(row);
			};
		};
		return rows;
	};

};

// The global People bucket is injected separately from object search.
// A matched member page takes precedence over a second, generic hit.
export const mergePeopleMatches = (injected: any[], items: any[]) => {
	const identities = new Set(items.filter(it => it.isLinkedMember).map(it => it.identity));
	return injected.filter(it => !it.isPersonMatch || !identities.has(it.identity));
};
