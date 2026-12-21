const { withAndroidManifest } = require('expo/config-plugins');

const LAUNCHER = 'android.intent.category.LAUNCHER';

/** Le lanceur passe par les alias de modules/app-icon, un par icône : MainActivity ne doit plus y figurer. */
module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    const activity = c.modResults.manifest.application[0].activity.find((a) => a.$['android:name'] === '.MainActivity');
    activity['intent-filter'] = (activity['intent-filter'] ?? []).filter(
      (f) => !(f.category ?? []).some((x) => x.$['android:name'] === LAUNCHER),
    );
    return c;
  });
