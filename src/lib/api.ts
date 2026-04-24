import axios from 'axios';
import { getApiBaseUrl, getMediaBaseUrl } from '@/lib/public-app-config';

export function resolveMediaUrl(path?: string | null): string {
    if (!path) {
        return '';
    }

    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    return `${getMediaBaseUrl()}${path}`;
}

export function isGeneratedPlaceholderUrl(path?: string | null): boolean {
    if (!path) {
        return false;
    }

    return path.includes('placehold.co');
}

const api = axios.create();

api.interceptors.request.use((config) => {
    config.baseURL = getApiBaseUrl();
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;
