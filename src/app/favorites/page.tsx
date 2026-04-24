'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api, { isGeneratedPlaceholderUrl, resolveMediaUrl } from '@/lib/api';
import { useNotifications } from '@/context/NotificationContext';
import SoftSelect from '@/components/SoftSelect';
import styles from '../page.module.css';

type DealType = 'sell' | 'rent' | 'exchange' | 'free';

type AdImage = {
    id: string;
    image_url: string;
    is_main: boolean;
};

type Ad = {
    id: string;
    title: string;
    price: number;
    deal_type: DealType;
    main_image?: string | null;
    images?: AdImage[];
};

type AdsResponse = {
    data: Ad[];
    page?: number;
    limit?: number;
    total?: number;
};

const dealTypeLabels: Record<DealType, string> = {
    sell: 'Продажа',
    rent: 'Аренда',
    exchange: 'Обмен',
    free: 'Даром',
};

function getPreviewImageSrc(ad: Ad) {
    if (Array.isArray(ad.images)) {
        const realImage = ad.images.find((image) => !isGeneratedPlaceholderUrl(image.image_url));
        return realImage ? resolveMediaUrl(realImage.image_url) : '/default.jpg';
    }

    if (ad.main_image && !isGeneratedPlaceholderUrl(ad.main_image)) {
        return resolveMediaUrl(ad.main_image);
    }

    return '/default.jpg';
}

export default function FavoritesPage() {
    const [ads, setAds] = useState<Ad[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState<number | null>(null);
    const [limit, setLimit] = useState(20);
    const { showToast } = useNotifications();

    useEffect(() => {
        setLoading(true);
        api.get('/favorites', { params: { page, limit } })
            .then((res) => {
                const response: AdsResponse = res.data;
                setAds(response.data || []);
                setTotal(typeof response.total === 'number' ? response.total : null);
            })
            .finally(() => setLoading(false));
    }, [limit, page]);

    const totalPages = total ? Math.ceil(total / limit) : null;
    const canGoNext = totalPages ? page < totalPages : ads.length === limit;

    const handleRemoveFavorite = async (event: React.MouseEvent, id: string) => {
        event.preventDefault();
        event.stopPropagation();

        try {
            await api.post(`/ads/${id}/favorite`);
            setAds((prev) => prev.filter((ad) => ad.id !== id));
            setTotal((prev) => {
                const currentTotal = prev ?? ads.length;
                const nextTotal = Math.max(0, currentTotal - 1);
                const nextTotalPages = Math.max(1, Math.ceil(nextTotal / limit));

                if (page > nextTotalPages) {
                    setPage(nextTotalPages);
                }

                return nextTotal;
            });
            showToast('Объявление удалено из избранного', 'success');
        } catch {
            showToast('Не удалось обновить избранное', 'error');
        }
    };

    return (
        <div className={`appShell ${styles.page}`}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className="softButton">На главную</Link>
                <span className="statusPill">{ads.length} сохранено</span>
            </header>

            <main className={styles.main}>
                <section className={`surfacePanel ${styles.introCard}`}>
                    <div className={styles.introCopy}>
                        <h1>Избранное</h1>
                        <p>Сохранённые объявления.</p>
                    </div>
                </section>

                <section className={styles.catalogSection}>
                    <div className={styles.listToolbar}>
                        <label className={styles.limitControl}>
                            <span>На странице</span>
                            <SoftSelect
                                value={String(limit)}
                                onChange={(value) => {
                                    setPage(1);
                                    setLimit(Number(value));
                                }}
                                placeholder="На странице"
                                className={styles.limitSelect}
                                options={[
                                    { value: '12', label: '12' },
                                    { value: '20', label: '20' },
                                    { value: '40', label: '40' },
                                ]}
                            />
                        </label>
                    </div>

                    {loading ? (
                        <div className={`surfacePanel ${styles.loader}`}>Загрузка избранного...</div>
                    ) : ads.length > 0 ? (
                        <>
                            <div className={styles.grid}>
                                {ads.map((ad) => {
                                    const isWarmTone = ad.deal_type === 'rent' || ad.deal_type === 'free';
                                    const previewImageSrc = getPreviewImageSrc(ad);

                                    return (
                                        <Link href={`/ads/${ad.id}`} key={ad.id} className={styles.card}>
                                            <div className={styles.imagePlaceholder}>
                                                <img
                                                    src={previewImageSrc}
                                                    alt={ad.title}
                                                    className={styles.cardImg}
                                                />
                                            </div>

                                            <div className={styles.cardBody}>
                                                <div className={styles.cardTop}>
                                                    <span className={styles.dealType} data-tone={isWarmTone ? 'orange' : 'green'}>
                                                        {dealTypeLabels[ad.deal_type]}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className={styles.cardMetaButton}
                                                        onClick={(event) => handleRemoveFavorite(event, ad.id)}
                                                        aria-label="Удалить из избранного"
                                                    >
                                                        ♥
                                                    </button>
                                                </div>

                                                <h2 className={styles.title}>{ad.title}</h2>

                                                <div className={styles.priceRow}>
                                                    <div className={styles.price}>{ad.price} ₽</div>
                                                </div>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="surfacePanel emptyState">
                            <div className="emptyStateBadge">♡</div>
                            <div>
                                <h3>В избранном пока пусто</h3>
                                <p className="mutedText">Сохранённые объявления появятся здесь.</p>
                            </div>
                        </div>
                    )}

                    <div className={styles.pagination}>
                        {page > 1 && (
                            <button
                                type="button"
                                className="softButton"
                                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                            >
                                Назад
                            </button>
                        )}
                        <span className={styles.paginationText}>
                            {totalPages ? `Страница ${page} из ${totalPages}` : `Страница ${page}`}
                        </span>
                        {canGoNext && (
                            <button
                                type="button"
                                className="softButton"
                                onClick={() => setPage((prev) => prev + 1)}
                            >
                                Вперёд
                            </button>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
