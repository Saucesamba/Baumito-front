import fs from 'fs';
import path from 'path';

export type AppConfig = {
    admin_id: string;
    support_ad_id: string;
    api_base_url: string;
    media_base_url: string;
};

const defaultConfig: AppConfig = {
    admin_id: '',
    support_ad_id: '',
    api_base_url: 'http://localhost:8080/api/v1',
    media_base_url: 'http://localhost:8080',
};

const envKeyMap: Record<keyof AppConfig, string> = {
    admin_id: 'ADMIN_ID',
    support_ad_id: 'SUPPORT_AD_ID',
    api_base_url: 'API_BASE_URL',
    media_base_url: 'MEDIA_BASE_URL',
};

export function readAppConfig(): AppConfig {
    const nextConfig = { ...defaultConfig };

    for (const [configKey, envKey] of Object.entries(envKeyMap) as Array<[keyof AppConfig, string]>) {
        const envValue = process.env[envKey];
        if (envValue) {
            nextConfig[configKey] = envValue;
        }
    }

    try {
        const configPath = path.join(process.cwd(), 'config.yaml');
        const source = fs.readFileSync(configPath, 'utf8');

        for (const rawLine of source.split('\n')) {
            const line = rawLine.trim();

            if (!line || line.startsWith('#')) {
                continue;
            }

            const separatorIndex = line.indexOf(':');

            if (separatorIndex === -1) {
                continue;
            }

            const key = line.slice(0, separatorIndex).trim();
            const value = line.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, '');

            if (
                key === 'admin_id' ||
                key === 'support_ad_id' ||
                key === 'api_base_url' ||
                key === 'media_base_url'
            ) {
                nextConfig[key] = value;
            }
        }

        return nextConfig;
    } catch {
        return nextConfig;
    }
}
