'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import api, { isGeneratedPlaceholderUrl, resolveMediaUrl } from '@/lib/api';
import { getUserId } from '@/lib/auth';
import { useNotifications } from '@/context/NotificationContext';
import styles from './details.module.css';

type DealType = 'sell' | 'rent' | 'exchange' | 'free';

type AdImage = {
    id: string;
    image_url: string;
    is_main: boolean;
};

type Ad = {
    id: string;
    user_id: string;
    title: string;
    description: string;
    price: number;
    deal_type: DealType;
    main_image?: string | null;
    images?: AdImage[];
    extra_props?: Record<string, string | number | boolean>;
};

const dealTypeLabels: Record<DealType, string> = {
    sell: 'Продажа',
    rent: 'Аренда',
    exchange: 'Обмен',
    free: 'Даром',
};

export default function AdDetailsPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const [ad, setAd] = useState<Ad | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentImgIndex, setCurrentImgIndex] = useState(0);
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [reportLoading, setReportLoading] = useState(false);
    const currentUserId = getUserId();
    const id = params.id;
    const { showToast } = useNotifications();

    useEffect(() => {
        api.get(`/ads/${id}`)
            .then((res) => setAd(res.data))
            .catch(() => router.push('/'))
            .finally(() => setLoading(false));
    }, [id, router]);

    const handleFavorite = async () => {
        try {
            await api.post(`/ads/${id}/favorite`);
            showToast('Объявление добавлено в избранное', 'success');
        } catch {
            showToast('Войдите, чтобы сохранять объявления', 'error');
        }
    };

    const handleReport = async () => {
        if (!reportReason.trim()) {
            showToast('Опишите причину жалобы', 'error');
            return;
        }

        try {
            setReportLoading(true);
            await api.post(`/ads/${id}/report`, { reason: reportReason.trim() });
            showToast('Жалоба отправлена', 'success');
            setIsReportOpen(false);
            setReportReason('');
        } catch {
            showToast('Ошибка при отправке жалобы', 'error');
        } finally {
            setReportLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Вы уверены, что хотите удалить объявление?')) {
            return;
        }

        try {
            await api.delete(`/ads/${id}`);
            router.push('/');
        } catch {
            showToast('Ошибка при удалении', 'error');
        }
    };

    const handleStartChat = async () => {
        try {
            await api.post('/chats/messages', {
                ad_id: id,
                content: 'Привет! Меня заинтересовало ваше объявление.',
            });
            router.push('/chats');
        } catch {
            router.push('/login');
        }
    };

    if (loading) {
        return <div className={styles.container}>Загрузка...</div>;
    }

    if (!ad) {
        return null;
    }

    const realImages = Array.isArray(ad.images)
        ? ad.images.filter((image) => !isGeneratedPlaceholderUrl(image.image_url))
        : [];

    const images = realImages.length > 0
        ? realImages
        : ad.main_image && !isGeneratedPlaceholderUrl(ad.main_image)
            ? [{ id: 'main', image_url: ad.main_image, is_main: true }]
            : [];

    const hasImages = images.length > 0;
    const fallbackImageSrc = '/default.jpg';

    const nextPhoto = () => {
        if (!hasImages) {
            return;
        }

        setCurrentImgIndex((prev) => (prev + 1) % images.length);
    };

    const prevPhoto = () => {
        if (!hasImages) {
            return;
        }

        setCurrentImgIndex((prev) => (prev - 1 + images.length) % images.length);
    };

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
                                        src={resolveMediaUrl(images[currentImgIndex].image_url)}
                                        alt={ad.title}
                                        className={styles.mainImage}
                                    />

                                    {images.length > 1 && (
                                        <>
                                            <button className={`${styles.navBtn} ${styles.prev}`} onClick={prevPhoto}>‹</button>
                                            <button className={`${styles.navBtn} ${styles.next}`} onClick={nextPhoto}>›</button>
                                            <div className={styles.counter}>
                                                {currentImgIndex + 1} / {images.length}
                                            </div>
                                        </>
                                    )}
                                </div>

                                {images.length > 1 && (
                                    <div className={styles.thumbnails}>
                                        {images.map((image, idx) => (
                                            <div
                                                key={image.id}
                                                className={`${styles.thumbItem} ${idx === currentImgIndex ? styles.activeThumb : ''}`}
                                                onClick={() => setCurrentImgIndex(idx)}
                                            >
                                                <img src={resolveMediaUrl(image.image_url)} alt="миниатюра" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className={styles.noPhoto}>
                                <img
                                    src={fallbackImageSrc}
                                    alt={`Изображение по умолчанию для ${ad.title}`}
                                    className={styles.mainImage}
                                />
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.sidebar}>
                    <h1 className={styles.price}>{ad.price.toLocaleString()} ₽</h1>
                    <h2 className={styles.title}>{ad.title}</h2>

                    <button onClick={handleStartChat} className={styles.chatBtn}>
                        Написать продавцу
                    </button>

                    <div className={styles.actionRow}>
                        <button onClick={handleFavorite} className={styles.favBtn}>В избранное</button>
                        <button onClick={() => setIsReportOpen(true)} className={styles.reportBtn}>Пожаловаться</button>
                    </div>

                    {currentUserId === ad.user_id && (
                        <>
                            <Link href={`/ads/${ad.id}/edit`} className={styles.editBtn}>Редактировать объявление</Link>
                            <button onClick={handleDelete} className={styles.deleteBtn}>Удалить моё объявление</button>
                        </>
                    )}

                    <div className={styles.sellerInfo}>
                        <p>ID продавца: {ad.user_id.substring(0, 8)}...</p>
                        <p>Тип сделки: {dealTypeLabels[ad.deal_type]}</p>
                    </div>
                </div>

                <div className={styles.content}>
                    <h3>Описание</h3>
                    <p className={styles.descriptionText}>{ad.description}</p>

                    {ad.extra_props && Object.keys(ad.extra_props).length > 0 && (
                        <div className={styles.props}>
                            <h3>Характеристики</h3>
                            <ul>
                                {Object.entries(ad.extra_props).map(([key, value]) => (
                                    <li key={key}>
                                        <strong>{key}:</strong> {String(value)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            {isReportOpen && (
                <div className={styles.modalOverlay} onClick={() => !reportLoading && setIsReportOpen(false)}>
                    <div className={styles.modalCard} onClick={(event) => event.stopPropagation()}>
                        <div className={styles.modalHead}>
                            <h3>Пожаловаться на объявление</h3>
                            <button
                                type="button"
                                className={styles.modalClose}
                                onClick={() => !reportLoading && setIsReportOpen(false)}
                            >
                                ×
                            </button>
                        </div>
                        <p className={styles.modalText}>Коротко опишите проблему, чтобы модератору было понятно, что проверить.</p>
                        <textarea
                            className={styles.modalTextarea}
                            placeholder="Например: спам, запрещённый товар, мошенничество..."
                            value={reportReason}
                            onChange={(event) => setReportReason(event.target.value)}
                            rows={5}
                        />
                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                className={styles.modalGhost}
                                onClick={() => !reportLoading && setIsReportOpen(false)}
                            >
                                Отмена
                            </button>
                            <button
                                type="button"
                                className={styles.modalSubmit}
                                onClick={handleReport}
                                disabled={reportLoading}
                            >
                                {reportLoading ? 'Отправка...' : 'Отправить жалобу'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
