import React, { createContext } from 'react';
import * as I from 'Interface';
import { Icon } from 'Component';

// Keep read-only fields on the snapshot and navigation on the real card.
export const MemberCardContext = createContext({ profileId: '', rootId: '' });

interface Props {
	profileId: string;
	spaceId: string;
	close?: (done: () => void) => void;
};

const PersonCardLink = ({ profileId, spaceId, close }: Props) => {
	const canEdit = U.Space.canMyParticipantWrite(spaceId);
	const ru = S.Common.interfaceLang.startsWith('ru');
	const label = canEdit ?
		(ru ? 'Редактировать страницу' : 'Edit page') :
		(ru ? 'Посмотреть страницу' : 'View page');
	const open = () => U.Object.openRoute({ id: profileId, spaceId, layout: I.ObjectLayout.Human });
	return (
		<button
			type="button"
			className="openPersonCard"
			onClick={e => {
				e.stopPropagation();
				close ? close(open) : open();
			}}
		>
			{canEdit ? <Icon name="common/edit" size={14} /> : null}
			{label}
		</button>
	);
};

export default PersonCardLink;
