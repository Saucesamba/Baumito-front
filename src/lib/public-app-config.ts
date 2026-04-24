export type PublicAppConfig = {
    api_base_url: string;
    media_base_url: string;
};

const defaultPublicConfig: PublicAppConfig = {
    api_base_url: 'http://localhost:8080/api/v1',
    media_base_url: 'http://localhost:8080',
};

declare global {
    interface Window {
        __APP_CONFIG__?: Partial<PublicAppConfig>;
    }
}

function getWindowConfig(): Partial<PublicAppConfig> | null {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.__APP_CONFIG__ ?? null;
}

export function getPublicAppConfig(): PublicAppConfig {
    const windowConfig = getWindowConfig();

    return {
        api_base_url: windowConfig?.api_base_url || defaultPublicConfig.api_base_url,
        media_base_url: windowConfig?.media_base_url || defaultPublicConfig.media_base_url,
    };
}

export function getApiBaseUrl(): string {
    return getPublicAppConfig().api_base_url;
}

export function getMediaBaseUrl(): string {
    return getPublicAppConfig().media_base_url;
}

export function getWsBaseUrl(): string {
    return getApiBaseUrl()
        .replace('http://', 'ws://')
        .replace('https://', 'wss://');
}
