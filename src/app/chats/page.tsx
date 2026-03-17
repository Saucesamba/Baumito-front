'use client';
import { useEffect, useState, useRef } from 'react';
import api from '@/lib/api';
import styles from './chats.module.css';
import Link from 'next/link';
import { useNotifications } from '@/context/NotificationContext';

export default function ChatsPage() {
    const [chats, setChats] = useState([]);
    const [activeChat, setActiveChat] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const ws = useRef<WebSocket | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { refreshUnread, lastMessage } = useNotifications(); // Берем данные из контекста

    // Автопрокрутка вниз
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        api.get('/chats').then(res => setChats(res.data.data || []));
    }, []);

    useEffect(() => {
        if (lastMessage) {
            // Если открыт чат, в который пришло сообщение — добавляем его в список
            if (activeChat && lastMessage.chat_id === activeChat.id) {
                setMessages(prev => [...prev, lastMessage]);
                // Сразу помечаем как прочитанное, так как мы в этом чате
                api.patch(`/chats/${activeChat.id}/read`).then(() => refreshUnread());
            }
            // В любом случае обновляем список чатов слева
            api.get('/chats').then(res => setChats(res.data.data || []));
        }
    }, [lastMessage]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const selectChat = async (chat: any) => {
        setActiveChat(chat);

        // Помечаем как прочитанное
        await api.patch(`/chats/${chat.id}/read`);

        // СРАЗУ обновляем глобальный счетчик, чтобы цифра в шапке уменьшилась
        refreshUnread();

        // Грузим сообщения...
        api.get(`/chats/${chat.id}/messages`).then(res => setMessages(res.data.data));
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeChat) return;

        try {
            await api.post('/chats/messages', {
                ad_id: activeChat.ad_id,
                content: newMessage
            });
            // Добавляем своё сообщение
            setMessages(prev => [...prev, { content: newMessage, sender_id: 'me' }]);
            setNewMessage('');
        } catch (err) {
            console.error("Ошибка отправки");
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.sidebar}>
                <header className={styles.header}>
                    <Link href="/">← На главную</Link>
                    <h3 style={{margin: 0}}>Чаты</h3>
                </header>
                <div className={styles.chatList}>
                    {chats.map((chat: any) => (
                        <div
                            key={chat.id}
                            className={`${styles.chatItem} ${activeChat?.id === chat.id ? styles.active : ''}`}
                            onClick={() => selectChat(chat)}
                        >
                            <p className={styles.chatTitle}>Объявление: {chat.ad_id.substring(0,8)}</p>
                            <span className={styles.lastMsg}>Открыть переписку</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className={styles.chatArea}>
                {activeChat ? (
                    <>
                        <div className={styles.activeChatHeader}>
                            <strong>Объявление #{activeChat.ad_id.substring(0,8)}</strong>
                        </div>
                        <div className={styles.messages}>
                            {messages.map((m, i) => (
                                <div key={i} className={`${styles.messageRow} ${m.sender_id === 'me' ? styles.myMsgRow : styles.theirMsgRow}`}>
                                    <div className={`${styles.bubble} ${m.sender_id === 'me' ? styles.myMsg : styles.theirMsg}`}>
                                        {m.content}
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                        <form onSubmit={sendMessage} className={styles.inputArea}>
                            <input
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                placeholder="Напишите сообщение..."
                            />
                            <button type="submit">
                                ✈
                            </button>
                        </form>
                    </>
                ) : (
                    <div className={styles.empty}>
                        <div className={styles.emptyIcon}>✉</div>
                        <p>Выберите чат, чтобы начать общение</p>
                    </div>
                )}
            </div>
        </div>
    );
}