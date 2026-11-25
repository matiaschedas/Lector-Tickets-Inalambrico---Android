const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const withNetworkSecurityConfig = (config) => {
  // 1. Copiar network-security-config.xml a la carpeta res/xml de Android
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const resXmlDir = path.join(
        config.modRequest.platformProjectRoot,
        'app/src/main/res/xml'
      );
      if (!fs.existsSync(resXmlDir)) {
        fs.mkdirSync(resXmlDir, { recursive: true });
      }
      const srcFile = path.join(config.modRequest.projectRoot, 'network-security-config.xml');
      const destFile = path.join(resXmlDir, 'network_security_config.xml');
      fs.copyFileSync(srcFile, destFile);
      return config;
    },
  ]);

  // 2. Modificar AndroidManifest.xml para incluir android:networkSecurityConfig y android:usesCleartextTraffic
  config = withAndroidManifest(config, (config) => {
    const mainApplication = config.modResults.manifest.application[0];
    mainApplication.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    mainApplication.$['android:usesCleartextTraffic'] = 'true';
    return config;
  });

  return config;
};

module.exports = withNetworkSecurityConfig;
