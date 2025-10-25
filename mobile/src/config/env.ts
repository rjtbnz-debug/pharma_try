import Constants from 'expo-constants';

interface ExtraConfig {
  apiBaseUrl?: string;
}

interface AppConfig {
  apiBaseUrl: string;
}

const getExtraConfig = (): ExtraConfig => {
  const extra = Constants.expoConfig?.extra ?? Constants.manifest?.extra;

  if (!extra) {
    return {};
  }

  return extra as ExtraConfig;
};

export const env: AppConfig = {
  apiBaseUrl: getExtraConfig().apiBaseUrl ?? 'https://api.example.com'
};
