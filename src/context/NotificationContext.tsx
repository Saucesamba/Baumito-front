'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import api from '@/lib/api';
import { getWsBaseUrl } from '@/lib/public-app-config';

type ToastTone = 'success' | 'error' | 'info';

type LastMessage = {
    type?: string;
    chat_id?: string;
    content?: string;
    sender_id?: string;
};

type Toast = {
    id: number;
    message: string;
    tone: ToastTone;
};

const NotificationContext = createContext<{
    unreadCount: number;
    refreshUnread: () => void;
    lastMessage: LastMessage | null;
    showToast: (message: string, tone?: ToastTone) => void;
}>({
    unreadCount: 0,
    refreshUnread: () => {},
    lastMessage: null,
    showToast: () => {},
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [unreadCount, setUnreadCount] = useState(0);
    const [lastMessage, setLastMessage] = useState<LastMessage | null>(null);
    const [toasts, setToasts] = useState<Toast[]>([]);
    const ws = useRef<WebSocket | null>(null);
    const toastIdRef = useRef(0);

    const showToast = (message: string, tone: ToastTone = 'info') => {
        toastIdRef.current += 1;
        const id = toastIdRef.current;

        setToasts((prev) => [...prev, { id, message, tone }]);

        window.setTimeout(() => {
            setToasts((prev) => prev.filter((toast) => toast.id !== id));
        }, 3200);
    };

    const refreshUnread = async () => {
        try {
            const res = await api.get('/chats/unread/count');
            setUnreadCount(res.data.count || 0);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            return;
        }

        refreshUnread();

        const connectWS = () => {
            ws.current = new WebSocket(`${getWsBaseUrl()}/ws?token=${token}`);

            ws.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'new_message') {
                    setLastMessage(data);
                    refreshUnread();
                }
            };

            ws.current.onclose = () => window.setTimeout(connectWS, 3000);
        };

        connectWS();
        return () => ws.current?.close();
    }, []);

    return (
        <NotificationContext.Provider value={{ unreadCount, refreshUnread, lastMessage, showToast }}>
            {children}
            <div className="toastStack" aria-live="polite" aria-atomic="true">
                {toasts.map((toast) => (
                    <div key={toast.id} className={`toastItem toastItem--${toast.tone}`}>
                        {toast.message}
                    </div>
                ))}
            </div>
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => useContext(NotificationContext);
