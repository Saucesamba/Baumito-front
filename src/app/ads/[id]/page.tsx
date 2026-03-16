'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import styles from './details.module.css';
import Link from 'next/link';
import { getUserId } from '@/lib/auth';


export default function AdDetailsPage() {
    const { id } = useParams();
    const router = useRouter();
    const [ad, setAd] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const currentUserId = getUserId();

    // 1. Добавить в избранное
    const handleFavorite = async () => {
        try {
            await api.post(`/ads/${id}/favorite`);
            alert("Добавлено в избранное!");
        } catch (err) { alert("Войдите, чтобы сохранять объявления"); }
    };

    // 2. Пожаловаться
    const handleReport = async () => {
        const reason = prompt("Опишите причину жалобы:");
        if (!reason) return;
        try {
            await api.post(`/ads/${id}/report`, { reason });
            alert("Жалоба отправлена");
        } catch (err) { alert("Ошибка при отправке"); }
    };

    // 3. Удалить (только владелец)
    const handleDelete = async () => {
        if (!confirm("Вы уверены, что хотите удалить объявление?")) return;
        try {
            await api.delete(`/ads/${id}`);
            router.push('/');
        } catch (err) { alert("Ошибка при удалении"); }
    };

    // Состояние для текущей фотографии в карусели
    const [currentImgIndex, setCurrentImgIndex] = useState(0);

    useEffect(() => {
        api.get(`/ads/${id}`)
            .then(res => setAd(res.data))
            .catch(() => router.push('/'))
            .finally(() => setLoading(false));
    }, [id]);

    const handleStartChat = async () => {
        try {
            await api.post('/chats/messages', {
                ad_id: id,
                content: "Привет! Меня заинтересовало ваше объявление."
            });
            router.push('/chats');
        } catch (err) {
            router.push('/login');
        }
    };

    // Функции переключения фото
    const nextPhoto = () => {
        if (!ad.images) return;
        setCurrentImgIndex((prev) => (prev + 1) % ad.images.length);
    };

    const prevPhoto = () => {
        if (!ad.images) return;
        setCurrentImgIndex((prev) => (prev - 1 + ad.images.length) % ad.images.length);
    };

    if (loading) return <div className={styles.container}>Загрузка...</div>;
    if (!ad) return null;

    const hasImages = ad.images && ad.images.length > 0;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className={styles.backBtn}>← Назад</Link>
                <div className={styles.logo}>CAMPUS</div>
            </header>

            <div className={styles.mainGrid}>
                <div className={styles.gallerySection}>
                    <div className={styles.carousel}>
                        {hasImages ? (
                            <>
                                <div className={styles.mainImageWrapper}>
                                    <img
                                        src={`http://localhost:9000${ad.images[currentImgIndex].image_url}`}
                                        alt={ad.title}
                                        className={styles.mainImage}
                                    />

                                    {/* Кнопки управления появляются только если фото > 1 */}
                                    {ad.images.length > 1 && (
                                        <>
                                            <button className={`${styles.navBtn} ${styles.prev}`} onClick={prevPhoto}>‹</button>
                                            <button className={`${styles.navBtn} ${styles.next}`} onClick={nextPhoto}>›</button>
                                            <div className={styles.counter}>
                                                {currentImgIndex + 1} / {ad.images.length}
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Миниатюры под главным фото */}
                                <div className={styles.thumbnails}>
                                    {ad.images.map((img: any, idx: number) => (
                                        <div
                                            key={img.id}
                                            className={`${styles.thumbItem} ${idx === currentImgIndex ? styles.activeThumb : ''}`}
                                            onClick={() => setCurrentImgIndex(idx)}
                                        >
                                            <img src={`http://localhost:9000${img.image_url}`} alt="мини" />
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className={styles.noPhoto}>Фотографий нет</div>
                        )}
                    </div>
                </div>

                <div className={styles.sidebar}>
                    <h1 className={styles.price}>{ad.price.toLocaleString()} ₽</h1>
                    <h2 className={styles.title}>{ad.title}</h2>

                    <button onClick={handleStartChat} className={styles.chatBtn}>
                        Написать продавцу
                    </button>

                    {/* КНОПКИ ДЕЙСТВИЙ */}
                    <div className={styles.actionRow}>
                        <button onClick={handleFavorite} className={styles.favBtn}>💙 В избранное</button>
                        <button onClick={handleReport} className={styles.reportBtn}>🚩 Пожаловаться</button>
                    </div>

                    {/* КНОПКА УДАЛЕНИЯ (показываем только владельцу) */}
                    {currentUserId === ad.user_id && (
                        <button onClick={handleDelete} className={styles.deleteBtn}>🗑️ Удалить моё объявление</button>
                    )}
                    
                    <div className={styles.sellerInfo}>
                        <p>ID Продавца: {ad.user_id.substring(0, 8)}...</p>
                        <p>Тип: {ad.deal_type === 'sell' ? 'Продажа' : 'Аренда'}</p>
                    </div>
                </div>

                <div className={styles.content}>
                    <h3>Описание</h3>
                    <p className={styles.descriptionText}>{ad.description}</p>

                    {ad.extra_props && Object.keys(ad.extra_props).length > 0 && (
                        <div className={styles.props}>
                            <h3>Характеристики</h3>
                            <ul>
                                {Object.entries(ad.extra_props).map(([key, val]: any) => (
                                    <li key={key}><strong>{key}:</strong> {val}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}