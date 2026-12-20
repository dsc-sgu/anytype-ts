import * as I from 'Interface';
import { dscFixes } from './dsc';
import { createHelpers } from './common';
import v058 from './v058';
import v057 from './v057';
import v056 from './v056';
import v055 from './v055';
import v054 from './v054';
import v053 from './v053';
import v052 from './v052';
import v051 from './v051';
import v050 from './v050';

const releases = [ v058, v057, v056, v055, v054, v053, v052, v051, v050 ];

export default () => {
	const h = createHelpers();
	const blocks = releases.flatMap((r, i) => (i === 0 ? r(h) : [ h.div(), ...r(h) ]));
	const fixes = dscFixes(h, U.Common.getElectron().version?.app);

	if (fixes.length) {
		const version = blocks.findIndex(it => it.style === I.TextStyle.Header4);
		blocks.splice(version + 1, 0, ...fixes);
	};

	return blocks;
};
