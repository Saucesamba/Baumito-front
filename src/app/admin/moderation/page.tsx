'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import styles from './moderation.module.css';
import Link from 'next/link';

export default function AdminModerationPage() {
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadAds = () => {
        setLoading(true);
        api.get('/admin/moderation')
            .then(res => setAds(res.data.data || []))
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadAds(); }, []);

    const handleAction = async (id: string, status: 'active' | 'rejected') => {
        try {
            await api.patch(`/admin/ads/${id}/status`, { status, reason: "Проверено модератором" });
            alert(status === 'active' ? "Одобрено" : "Отклонено");
            loadAds(); // Перезагружаем список
        } catch (err) {
            alert("Ошибка при модерации");
        }
    };

    return (
        <div className={styles.container}>
        <header className={styles.header}>
        <Link href="/" className={styles.logo}>ADMIN | CAMPUS</Link>
        <span>Панель модерации</span>
    </header>

    <main>
    <h1>Объявления на проверке ({ads.length})</h1>

    {loading ? <p>Загрузка...</p> : (
    <div className={styles.list}>
        {ads.length === 0 && <p>Новых объявлений пока нет</p>}
            {ads.map((ad: any) => (
                <div key={ad.id} className={styles.item}>
            <div className={styles.info}>
                <h3>{ad.title}</h3>
                <p>{ad.description}</p>
                <strong>{ad.price} ₽</strong>
            </div>
            <div className={styles.actions}>
            <button
                onClick={() => handleAction(ad.id, 'active')}
                className={styles.approveBtn}
                    >
                    Одобрить
                    </button>
                    <button
                onClick={() => handleAction(ad.id, 'rejected')}
                className={styles.rejectBtn}
                    >
                    Отклонить
                    </button>
                    </div>
                    </div>
            ))}
        </div>
    )}
        </main>
        </div>
    );
    }