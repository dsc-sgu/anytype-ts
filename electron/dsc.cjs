// Package the tagged checkout. Leave the profile, deep links and native messaging host unchanged.
const { build, version } = require('../package.json');
const release = process.env.VERSION;
if (!/^\d+\.\d+\.\d+-dsc\.[1-9]\d*$/.test(release) || release.split('-')[0] !== version) {
	throw new Error('DSC tag must match package.json');
}
const publish = [{ provider: 'generic', channel: 'dsc', url: 'https://github.com/nrydanov/anytype-ts/releases/latest/download/' }];
module.exports = {
	...build,
	beforeBuild: null, // use only the verified dist/anytypeHelper
	extraMetadata: { ...build.extraMetadata, version: release },
	files: [...build.files, 'LICENSE.md'],
	generateUpdatesFilesForAllChannels: false,
	mac: { ...build.mac, publish, identity: '-', artifactName: 'Anytype-patched-mac-arm64.zip' },
	linux: { ...build.linux, publish, artifactName: 'Anytype-patched.AppImage' },
};
