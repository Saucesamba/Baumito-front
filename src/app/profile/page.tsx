'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import styles from './profile.module.css';
import cardStyles from '../page.module.css';
import Link from 'next/link';

export default function ProfilePage() {
    const [user, setUser] = useState<any>(null);
    const [myAds, setMyAds] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Загружаем данные профиля и объявления параллельно
        Promise.all([
            api.get('/me'),
            api.get('/ads/my')
        ]).then(([userRes, adsRes]) => {
            setUser(userRes.data);
            setMyAds(adsRes.data.data || []);
            setLoading(false);
        })
    }, []);

    if (loading) return <div className={styles.container}>Загрузка...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className={styles.back}>← На главную</Link>
                <h1>Личный кабинет</h1>
            </header>

            <div className={styles.profileCard}>
                <div className={styles.avatarPlaceholder}>
                    {user.name[0]}
                </div>
                <div className={styles.info}>
                    <h2>{user.name}</h2>
                    <p>{user.email}</p>
                    <span className={styles.roleTag}>{user.role}</span>
                </div>
            </div>

            <section className={styles.adsSection}>
                <h3>Мои объявления ({myAds.length})</h3>
                <div className={cardStyles.grid}>
                    {myAds.map((ad: any) => (
                        <Link href={`/ads/${ad.id}`} key={ad.id} className={cardStyles.card}>
                            <div className={cardStyles.imagePlaceholder}>
                                {ad.main_image ? <img src={`http://localhost:9000${ad.main_image}`} alt="" /> : <span>Нет фото</span>}
                            </div>
                            <div className={styles.statusBadge}>{ad.status}</div>
                            <h4>{ad.title}</h4>
                            <p><strong>{ad.price} ₽</strong></p>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}