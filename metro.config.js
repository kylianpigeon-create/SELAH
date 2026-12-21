const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// La base des textes est embarquée telle quelle dans l'app.
config.resolver.assetExts.push('db');
// La démo web du KP Kit a ses propres dépendances : Metro n'a pas à la parcourir.
config.resolver.blockList = [].concat(config.resolver.blockList ?? [], [/\/motion-demo\/.*/]);

module.exports = config;
