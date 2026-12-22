const { withDangerousMod, withEntitlementsPlist, withXcodeProject } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

const ICON = 'AppIconWhite';

/** Ajoute l'icône blanche, que modules/app-icon active depuis les réglages. */
const withWhiteIcon = (config) =>
  withXcodeProject(
    withDangerousMod(config, ['ios', (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, c.modRequest.projectName, 'Images.xcassets', `${ICON}.appiconset`);
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(path.join(c.modRequest.projectRoot, 'assets/brand/icon-white.png'), path.join(dir, 'icon.png'));
      fs.writeFileSync(path.join(dir, 'Contents.json'), JSON.stringify({ images: [{ filename: 'icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'expo', version: 1 } }, null, 2));
      return c;
    }]),
    (c) => {
      const all = Object.values(c.modResults.pbxXCBuildConfigurationSection()).filter((x) => x.buildSettings?.ASSETCATALOG_COMPILER_APPICON_NAME);
      if (!all.length) throw new Error("withIos : la cible de l'app est introuvable, l'icône blanche ne peut pas être ajoutée.");
      for (const x of all) x.buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = ICON;
      return c;
    },
  );

/** Le rappel est programmé par l'app elle-même : sans notifications à distance, un compte Apple gratuit suffit pour signer. */
const withoutPush = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });

/** À placer avant expo-notifications dans app.json : le dernier plugin de la liste passe le premier. */
module.exports = (config) => withoutPush(withWhiteIcon(config));
