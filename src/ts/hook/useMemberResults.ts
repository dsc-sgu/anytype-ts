import { useEffect, useRef } from 'react';
import * as I from 'Interface';
import { MemberResults } from 'Lib/memberResults';

// Handlers bound at mount read the ref too. Load once per scope, not once
// per keystroke, and discard late replies after switching spaces/closing.
const useMemberResults = (scope: string | null, picker: boolean, onLoad: () => void) => {
	const index = useRef<MemberResults>(null);
	useEffect(() => {
		index.current = null;
		if (scope === null) {
			return;
		};
		let closed = false;
		const filters: I.Filter[] = [
			{ relationKey: 'type.uniqueKey', condition: I.FilterCondition.Equal, value: J.Constant.typeKey.profile },
			...['isArchived', 'isDeleted', 'isHidden', 'isHiddenDiscovery'].map(relationKey => ({
				relationKey, condition: I.FilterCondition.NotEqual, value: true,
			})),
		];
		const keys = picker ? J.Relation.default.concat([ 'spaceId', 'links' ]) : [ 'id', 'spaceId', 'links', 'email' ];
		const done = (message: any) => {
			if (closed || message.error.code) {
				return;
			};
			const records = (message.records || []).filter(it => it.links?.length && (!scope || (it.spaceId == scope)));
			index.current = new MemberResults(picker ? records.map(it => S.Detail.mapper(it)) : records);
			onLoad();
		};
		if (scope && (scope == S.Common.space)) {
			C.ObjectSearch(scope, filters, [], keys, '', 0, 0, done);
		} else {
			if (scope) {
				filters.push({ relationKey: 'spaceId', condition: I.FilterCondition.Equal, value: scope });
			};
			C.ObjectCrossSpaceSearch(filters, [], keys, '', 0, 0, done);
		};
		return () => { closed = true; };
	}, [ scope, picker ]);
	return index;
};

export default useMemberResults;
