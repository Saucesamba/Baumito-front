'use client';

import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getUserRole } from '@/lib/auth';
import { useNotifications } from '@/context/NotificationContext';

type Chat = {
    id: string;
    seller_id?: string;
    buyer_id?: string;
};

export default function AppFooter({
    adminId,
    supportAdId,
}: {
    adminId: string;
    supportAdId: string;
}) {
    const router = useRouter();
    const { showToast } = useNotifications();

    const handleSupportClick = async () => {
        const token = localStorage.getItem('token');

        if (!token) {
            router.push('/login');
            return;
        }

        if (getUserRole() === 'admin') {
            router.push('/chats');
            return;
        }

        try {
            if (adminId) {
                const chatsRes = await api.get('/chats');
                const chats: Chat[] = chatsRes.data.data || [];
                const supportChat = chats.find((chat) => chat.seller_id === adminId || chat.buyer_id === adminId);

                if (supportChat) {
                    router.push('/chats');
                    return;
                }
            }

            if (!supportAdId) {
                showToast('Укажите support_ad_id в config.yaml для чата с техподдержкой', 'error');
                return;
            }

            await api.post('/chats/messages', {
                ad_id: supportAdId,
                content: 'Здравствуйте! Нужна помощь от техподдержки.',
            });

            showToast('Чат с техподдержкой создан', 'success');
            router.push('/chats');
        } catch {
            showToast('Не удалось открыть чат с техподдержкой', 'error');
        }
    };

    return (
        <footer className="appFooterWrap">
            <div className="appFooter surfacePanel">
                <div className="appFooterCopy">
                    <span className="brandMark">Campus</span>
                    <p>Поддержка по вопросам объявлений, аккаунта и переписки.</p>
                </div>
                <button type="button" className="softButtonAccent appFooterButton" onClick={handleSupportClick}>
                    Техподдержка
                </button>
            </div>
        </footer>
    );
}
