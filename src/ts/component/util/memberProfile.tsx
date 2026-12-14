import React, { useEffect, useRef, useState } from 'react';
import Children from 'Component/page/elements/children';
import { MemberCardContext } from 'Component/util/personCardLink';
import { findMemberProfile, memberProfileView } from 'Lib/memberProfile';

interface Props {
	participantId: string;
	children: React.ReactNode;
	isPopup?: boolean;
};

let nextPreview = 0;

// A disposable ObjectShow snapshot, not a second ObjectOpen session. The
// surrounding Space member supplies the header; Children skips the Person's.
const MemberProfile = ({ participantId, isPopup, children }: Props) => {
	const spaceId = S.Common.space;
	const typeId = S.Record.typeKeyMapGet(J.Constant.typeKey.profile);
	const [ preview, setPreview ] = useState<{ participantId: string; rootId: string; profileId: string }>(null);
	const card = preview?.participantId == participantId ? preview : { rootId: '', profileId: '' };
	const { rootId } = card;
	const node = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setPreview(null);
		if (!participantId) {
			return;
		};
		let closed = false;
		let contextId = '';
		const active = () => !closed && (spaceId == S.Common.space);
		findMemberProfile(spaceId, typeId, participantId, objectId => {
			if (!active() || !objectId) {
				return;
			};

			// Inspect the response before filling the stores: the page may
			// have closed or moved to a different member in the meantime.
			const traceId = `member-preview-${++nextPreview}`;
			dispatcher.request('ObjectShow', { objectId, traceId, spaceId }, message => {
				if (!active() || message.error.code) {
					return;
				};
				const id = `${objectId}-${traceId}`;
				const view = memberProfileView(message.objectView, objectId, id);
				if (!view) {
					return;
				};
				contextId = id;
				dispatcher.onObjectView(id, '', view, false);
				setPreview({ participantId, rootId: id, profileId: objectId });
			});
		});

		return () => {
			closed = true;
			if (contextId) {
				Action.pageClose(false, contextId, false);
			};
		};
	}, [ spaceId, participantId, typeId ]);

	const hasBody = rootId && S.Block.getChildren(rootId, rootId, it => !it.isLayoutHeader()).length;
	return (
		<>
			<MemberCardContext.Provider value={card}>{children}</MemberCardContext.Provider>
			{hasBody ? (
				<div ref={node} className="memberProfile">
					<Children
						rootId={rootId}
						isPopup={isPopup}
						readonly={true}
						isInsidePreview={true}
						isSelectionDisabled={true}
						isContextMenuDisabled={true}
						getWrapperWidth={() => node.current?.clientWidth || 0}
					/>
				</div>
			) : null}
		</>
	);
};

export default MemberProfile;
