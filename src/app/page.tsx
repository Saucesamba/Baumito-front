'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { getUserRole } from '@/lib/auth'; // Импортируем нашу функцию роли
import styles from './page.module.css';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/context/NotificationContext';

export default function Home() {
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const router = useRouter();
    const { unreadCount } = useNotifications();

    useEffect(() => {
        // Проверяем состояние входа
        const token = localStorage.getItem('token');
        setIsLoggedIn(!!token);
        setRole(getUserRole());

        // Загружаем объявления
        api.get('/ads')
            .then(res => {
                setAds(res.data.data || []);
                setLoading(false);
            })
            .catch(err => {
                console.error("Ошибка загрузки:", err);
                setLoading(false);
            });
    }, []);

    const handleLogout = () => {
        localStorage.clear();
        window.location.reload(); // Перезагружаем страницу, чтобы обновить UI
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className={styles.logo}>CAMPUS</Link>

                <div className={styles.nav}>
                    {isLoggedIn ? (
                        <>
                            <Link href="/chats" className={styles.navLink}>
                                Сообщения
                                {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
                            </Link>
                            <Link href="/profile" className={styles.navLink}>Профиль</Link>
                            <Link href="/ads/create" className={styles.createBtn}>Подать объявление</Link>
                            <button onClick={handleLogout} className={styles.logoutBtn}>Выход</button>
                        </>
                    ) : (
                        <>
                            <Link href="/login" className={styles.navLink}>Вход</Link>
                            <Link href="/register" className={styles.createBtn}>Регистрация</Link>
                        </>
                    )}
                </div>
            </header>

            <main>
                <h1>Рекомендации для вас</h1>

                {loading ? (
                    <p className={styles.loader}>Загрузка объявлений...</p>
                ) : (
                    <div className={styles.grid}>
                        {ads.map((ad: any) => (
                            /* Клик по всей карточке ведет на детали объявления */
                            <Link href={`/ads/${ad.id}`} key={ad.id} className={styles.card}>
                                <div className={styles.imagePlaceholder}>
                                    {ad.main_image ? (
                                        <img src={`http://localhost:9000${ad.main_image}`} alt={ad.title}            className={styles.cardImg}
                                        />
                                    ) : (
                                        <span>Нет фото</span>
                                    )}
                                </div>
                                <div className={styles.cardBody}>
                                    <div className={styles.dealType}>
                                        {ad.deal_type === 'sell' ? '● Продажа' : '● Аренда'}
                                    </div>
                                    <h3 className={styles.title}>{ad.title}</h3>
                                    <div className={styles.price}>
                                        {ad.price.toLocaleString()} ₽
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}