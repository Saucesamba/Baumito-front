'use client';
import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import api from '@/lib/api';

const NotificationContext = createContext<{
    unreadCount: number;
    refreshUnread: () => void;
    lastMessage: any; // Добавляем поле для последнего пришедшего сообщения
}>({ unreadCount: 0, refreshUnread: () => {}, lastMessage: null });

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [unreadCount, setUnreadCount] = useState(0);
    const [lastMessage, setLastMessage] = useState<any>(null);
    const ws = useRef<WebSocket | null>(null);

    const refreshUnread = async () => {
        try {
            const res = await api.get('/chats/unread/count');
            setUnreadCount(res.data.count || 0);
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;

        refreshUnread();

        const connectWS = () => {
            ws.current = new WebSocket(`ws://localhost:8080/api/v1/ws?token=${token}`);

            ws.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'new_message') {
                    setLastMessage(data); // Сохраняем сообщение, чтобы ChatsPage его увидел
                    refreshUnread();      // Обновляем счетчик
                }
            };

            ws.current.onclose = () => setTimeout(connectWS, 3000); // Реконнект при обрыве
        };

        connectWS();
        return () => ws.current?.close();
    }, []);

    return (
        <NotificationContext.Provider value={{ unreadCount, refreshUnread, lastMessage }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => useContext(NotificationContext);