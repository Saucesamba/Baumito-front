'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Link from 'next/link';
import api, { isGeneratedPlaceholderUrl, resolveMediaUrl } from '@/lib/api';
import styles from './chats.module.css';
import { useNotifications } from '@/context/NotificationContext';

type Chat = {
    id: string;
    ad_id: string;
    seller_id?: string;
    buyer_id?: string;
};

type Message = {
    chat_id?: string;
    content: string;
    sender_id: string;
};

type AdPreview = {
    id: string;
    title: string;
    main_image?: string | null;
    images?: Array<{
        id: string;
        image_url: string;
        is_main: boolean;
    }>;
};

function getPreviewImageSrc(ad?: AdPreview | null) {
    if (!ad) {
        return '/default.jpg';
    }

    if (Array.isArray(ad.images)) {
        const realImage = ad.images.find((image) => !isGeneratedPlaceholderUrl(image.image_url));
        return realImage ? resolveMediaUrl(realImage.image_url) : '/default.jpg';
    }

    if (ad.main_image && !isGeneratedPlaceholderUrl(ad.main_image)) {
        return resolveMediaUrl(ad.main_image);
    }

    return '/default.jpg';
}

async function enrichChatsWithAds(chatItems: Chat[]) {
    const adEntries = await Promise.all(
        chatItems.map(async (chat) => {
            try {
                const res = await api.get(`/ads/${chat.ad_id}`);
                const ad: AdPreview = res.data;
                return [chat.ad_id, ad] as const;
            } catch {
                return [
                    chat.ad_id,
                    {
                        id: chat.ad_id,
                        title: `Объявление #${chat.ad_id.substring(0, 8)}`,
                        main_image: null,
                    },
                ] as const;
            }
        })
    );

    return Object.fromEntries(adEntries) as Record<string, AdPreview>;
}

export default function ChatsPage() {
    const [chats, setChats] = useState<Chat[]>([]);
    const [activeChat, setActiveChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [chatAds, setChatAds] = useState<Record<string, AdPreview>>({});
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { refreshUnread, lastMessage } = useNotifications();

    const handleIncomingMessage = useEffectEvent((message: Message) => {
        if (activeChat && message.chat_id === activeChat.id) {
            setMessages((prev) => [...prev, message]);
            api.patch(`/chats/${activeChat.id}/read`).then(() => refreshUnread());
        }

        api.get('/chats').then(async (res) => {
            const nextChats = res.data.data || [];
            setChats(nextChats);
            setChatAds(await enrichChatsWithAds(nextChats));
        });
    });

    useEffect(() => {
        api.get('/chats').then(async (res) => {
            const nextChats = res.data.data || [];
            setChats(nextChats);
            setChatAds(await enrichChatsWithAds(nextChats));
        });
    }, []);

    useEffect(() => {
        if (!lastMessage) {
            return;
        }

        if (lastMessage.content && lastMessage.sender_id) {
            handleIncomingMessage({
                chat_id: lastMessage.chat_id,
                content: lastMessage.content,
                sender_id: lastMessage.sender_id,
            });
        }
    }, [lastMessage]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const selectChat = async (chat: Chat) => {
        setActiveChat(chat);
        await api.patch(`/chats/${chat.id}/read`);
        refreshUnread();
        api.get(`/chats/${chat.id}/messages`).then((res) => setMessages(res.data.data));
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeChat) {
            return;
        }

        try {
            await api.post('/chats/messages', {
                ad_id: activeChat.ad_id,
                content: newMessage,
            });

            setMessages((prev) => [...prev, { content: newMessage, sender_id: 'me' }]);
            setNewMessage('');
        } catch {
            console.error('Ошибка отправки');
        }
    };

    const activeAd = activeChat ? chatAds[activeChat.ad_id] : null;

    return (
        <div className={`appShell ${styles.page}`}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className="softButton">На главную</Link>
                <span className="statusPill">{chats.length} чатов</span>
            </header>

            <section className={styles.workspace}>
                <aside className={`surfacePanel ${styles.sidebar}`}>
                    <h1 className={styles.sidebarTitle}>Чаты</h1>

                    <div className={styles.chatList}>
                        {chats.length > 0 ? chats.map((chat) => (
                            <div
                                key={chat.id}
                                className={`${styles.chatItem} ${activeChat?.id === chat.id ? styles.active : ''}`}
                                onClick={() => selectChat(chat)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                        event.preventDefault();
                                        selectChat(chat);
                                    }
                                }}
                            >
                                <div className={styles.chatPreview}>
                                    <div className={styles.chatThumb}>
                                        <img
                                            src={getPreviewImageSrc(chatAds[chat.ad_id])}
                                            alt={chatAds[chat.ad_id]?.title || `Объявление #${chat.ad_id.substring(0, 8)}`}
                                        />
                                    </div>
                                    <p className={styles.chatTitle}>
                                        {chatAds[chat.ad_id]?.title || `Объявление #${chat.ad_id.substring(0, 8)}`}
                                    </p>
                                </div>
                                <span className={styles.lastMsg}>Открыть переписку</span>
                            </div>
                        )) : (
                            <div className="emptyState">
                                <div className="emptyStateBadge">✉</div>
                                <div>
                                    <h3>Чатов пока нет</h3>
                                    <p className="mutedText">Новые диалоги появятся здесь.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </aside>

                <div className={`surfacePanel ${styles.chatArea}`}>
                    {activeChat ? (
                        <>
                            <div className={styles.activeChatHeader}>
                                <div className={styles.activeChatMeta}>
                                    <div className={styles.activeChatThumb}>
                                        <img
                                            src={getPreviewImageSrc(activeAd)}
                                            alt={activeAd?.title || `Объявление #${activeChat.ad_id.substring(0, 8)}`}
                                        />
                                    </div>
                                    <h2>{activeAd?.title || `Объявление #${activeChat.ad_id.substring(0, 8)}`}</h2>
                                </div>
                            </div>

                            <div className={styles.messages}>
                                {messages.map((message, index) => (
                                    <div
                                        key={index}
                                        className={`${styles.messageRow} ${message.sender_id === 'me' ? styles.myMsgRow : styles.theirMsgRow}`}
                                    >
                                        <div className={`${styles.bubble} ${message.sender_id === 'me' ? styles.myMsg : styles.theirMsg}`}>
                                            {message.content}
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            <form onSubmit={sendMessage} className={styles.inputArea}>
                                <input
                                    value={newMessage}
                                    onChange={(event) => setNewMessage(event.target.value)}
                                    placeholder="Напишите сообщение..."
                                    className={`softInput ${styles.messageInput}`}
                                />
                                <button type="submit" className={`softButtonAccent ${styles.sendButton}`}>✈</button>
                            </form>
                        </>
                    ) : (
                        <div className={styles.empty}>
                            <div className={styles.emptyIcon}>✉</div>
                            <div>
                                <h3>Выберите чат</h3>
                                <p>Сообщения откроются справа.</p>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
