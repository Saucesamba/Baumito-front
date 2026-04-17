import fs from 'fs';
import path from 'path';

type AppConfig = {
    admin_id: string;
    support_ad_id: string;
};

const defaultConfig: AppConfig = {
    admin_id: '',
    support_ad_id: '',
};

export function readAppConfig(): AppConfig {
    try {
        const configPath = path.join(process.cwd(), 'config.yaml');
        const source = fs.readFileSync(configPath, 'utf8');
        const nextConfig = { ...defaultConfig };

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

            if (key === 'admin_id' || key === 'support_ad_id') {
                nextConfig[key] = value;
            }
        }

        return nextConfig;
    } catch {
        return defaultConfig;
    }
}
