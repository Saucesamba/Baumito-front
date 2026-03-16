export function getUserRole(): string | null {
    if (typeof window === 'undefined') return null;

    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        // JWT состоит из 3 частей, разделенных точкой. Нам нужна вторая (payload).
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));

        const payload = JSON.parse(jsonPayload);
        return payload.role; // Возвращаем роль (admin/user)
    } catch (e) {
        return null;
    }
}

export function getUserId(): string | null {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        const payload = JSON.parse(window.atob(token.split('.')[1]));
        return payload.sub; // В JWT мы сохраняли ID в поле "sub"
    } catch (e) {
        return null;
    }
}

