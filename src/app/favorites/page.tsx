'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import styles from '../page.module.css'; // Используем сетку с главной
import Link from 'next/link';

export default function FavoritesPage() {
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/favorites')
            .then(res => setAds(res.data.data || []))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className={styles.logo}>CAMPUS</Link>
                <h1>Моё избранное</h1>
            </header>

            {loading ? <p>Загрузка...</p> : (
                <div className={styles.grid}>
                    {ads.length > 0 ? ads.map((ad: any) => (
                        <Link href={`/ads/${ad.id}`} key={ad.id} className={styles.card}>
                            <div className={styles.imagePlaceholder}>
                                {ad.main_image ? <img src={`http://localhost:9000${ad.main_image}`} alt="" /> : <span>Нет фото</span>}
                            </div>
                            <h3>{ad.title}</h3>
                            <p><strong>{ad.price} ₽</strong></p>
                        </Link>
                    )) : <p>В избранном пока пусто</p>}
                </div>
            )}
        </div>
    );
}