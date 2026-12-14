import * as I from 'Interface';
import Relation from 'Lib/relation';

// Match the existing profile -> space member link, not a display name or
// an account in another space. Never guess between two people's documents.
export const memberProfileFilters = (typeId: string, participantId: string): I.Filter[] => [
	{ relationKey: 'type', condition: I.FilterCondition.In, value: [ typeId ] },
	{ relationKey: 'links', condition: I.FilterCondition.In, value: [ participantId ] },
	...['isArchived', 'isDeleted', 'isHidden', 'isHiddenDiscovery'].map(relationKey => ({
		relationKey, condition: I.FilterCondition.NotEqual, value: true,
	})),
];

export const memberProfileId = (records: { id: string; links?: string[] }[], participantId: string): string => {
	if (records?.length != 1) {
		return '';
	};

	const { id, links } = records[0];
	const members = (links || []).filter(it => it.startsWith('_participant_'));
	return (members.length == 1) && (members[0] == participantId) ? id : '';
};

// The member owns the account header and graph links. Other properties are
// taken only from the configured headers, never from all Person details.
const accountFields = new Set([ 'type', 'name', 'description', 'identity', 'globalName', 'links', 'backlinks' ]);

export const memberHeaderRows = <T extends { relationKey: string }>(
	memberFields: T[], member: Record<string, any>, cardFields: T[], card: Record<string, any>,
) => {
	const rows: { relation: T; fromCard: boolean }[] = [];
	const seen = new Set<string>();
	const append = (fields: T[], values: Record<string, any>, fromCard: boolean) => {
		for (const relation of fields) {
			const key = relation.relationKey;
			const value = values[key];
			if (seen.has(key) || (fromCard && accountFields.has(key)) || Relation.isEmpty(value) ||
				((typeof value == 'string') && !value.trim())) {
				continue;
			};
			seen.add(key);
			rows.push({ relation, fromCard });
		};
	};
	append(memberFields, member, false);
	append(cardFields, card, true);
	return rows;
};

// Display-only: never copy the member's image into the Human or its icon editor.
export const profileImage = (
	profile: { iconImage?: string; links?: string[]; spaceId?: string },
	spaceId: string,
	resolve: (id: string) => { iconImage?: string; isActive?: boolean; isDeleted?: boolean } | null,
): string => {
	if (profile.iconImage || !spaceId || (profile.spaceId && (profile.spaceId != spaceId))) {
		return profile.iconImage || '';
	};
	const members = (profile.links || []).filter(id => id.startsWith('_participant_'));
	if ((members.length != 1) || !members[0].startsWith(`_participant_${spaceId.replace('.', '_')}_`)) {
		return '';
	};
	const member = resolve(members[0]);
	return (member?.isActive && !member.isDeleted && member.iconImage) || '';
};

export const findMemberProfile = (spaceId: string, typeId: string, participantId: string, done: (id: string) => void) => {
	if (!typeId || !spaceId || !participantId?.startsWith('_participant_') ||
		(participantId != U.Space.getParticipantId(spaceId, U.Space.getAccountFromParticipantId(participantId)))) {
		done('');
		return;
	};

	C.ObjectSearch(spaceId, memberProfileFilters(typeId, participantId), [], [ 'id', 'links' ], '', 0, 2, result => {
		done(result.error.code ? '' : memberProfileId(result.records, participantId));
	});
};

// Native block renderers expect the root block and its details to have the
// editor's context id. Keep this snapshot separate from a live editor which
// may already have the same Person open. Do not rewrite linked objects.
export const memberProfileView = (view: any, profileId: string, contextId: string) => {
	const root = view?.blocks?.find(it => it.id == profileId);
	const details = view?.details?.find(it => it.id == profileId)?.details;
	if (!root || !details || details.isArchived || details.isDeleted || details.isHidden || details.isHiddenDiscovery) {
		return null;
	};

	return {
		...view,
		rootId: contextId,
		blocks: view.blocks.map(it => it == root ? { ...it, id: contextId } : it),
		details: view.details.map(it => it.id == profileId ? { id: contextId, details: { ...details, id: contextId, isReadonly: true } } : it),
	};
};
