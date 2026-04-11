import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wartank.factorysiege',
  appName: 'War Tank: Factory Siege',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
