const { withAppBuildGradle } = require('expo/config-plugins');

const CONFIG = `    signingConfigs {
        if (System.getenv('SELAH_KEYSTORE')) {
            selah {
                storeFile file(System.getenv('SELAH_KEYSTORE'))
                storePassword System.getenv('SELAH_KEYSTORE_PASSWORD')
                keyAlias 'selah'
                keyPassword System.getenv('SELAH_KEYSTORE_PASSWORD')
            }
        }
`;
const RELEASE = /(\n        release \{[\s\S]*?signingConfig )signingConfigs\.debug/;

/** La version publiée est signée avec la clé de SELAH si scripts/build-apk.sh la fournit, sinon avec celle de développement. */
module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    const gradle = c.modResults.contents;
    if (gradle.includes('SELAH_KEYSTORE')) return c;
    if (!gradle.includes('    signingConfigs {\n') || !RELEASE.test(gradle)) {
      throw new Error('withReleaseSigning : build.gradle a changé de forme, la signature ne peut pas être réglée.');
    }
    c.modResults.contents = gradle
      .replace('    signingConfigs {\n', CONFIG)
      .replace(RELEASE, "$1(System.getenv('SELAH_KEYSTORE') ? signingConfigs.selah : signingConfigs.debug)");
    return c;
  });
