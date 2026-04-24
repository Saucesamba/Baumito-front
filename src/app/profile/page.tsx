'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api, { isGeneratedPlaceholderUrl, resolveMediaUrl } from '@/lib/api';
import SoftSelect from '@/components/SoftSelect';
import styles from './profile.module.css';
import cardStyles from '../page.module.css';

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
    status: string;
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

type User = {
    name: string;
    email: string;
    role: string;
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

export default function ProfilePage() {
    const [user, setUser] = useState<User | null>(null);
    const [myAds, setMyAds] = useState<Ad[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState<number | null>(null);
    const [limit, setLimit] = useState(12);

    useEffect(() => {
        setLoading(true);
        Promise.all([api.get('/me'), api.get('/ads/my', { params: { page, limit } })])
            .then(([userRes, adsRes]) => {
                setUser(userRes.data);
                const response: AdsResponse = adsRes.data;
                setMyAds(response.data || []);
                setTotal(typeof response.total === 'number' ? response.total : null);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [limit, page]);

    if (loading) {
        return (
            <div className="appShell">
                <div className="surfacePanel emptyState">
                    <div className="emptyStateBadge">◌</div>
                    <div>
                        <h3>Загрузка профиля...</h3>
                        <p className="mutedText">Собираем личные данные и ваши объявления.</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    const totalPages = total ? Math.ceil(total / limit) : null;
    const canGoNext = totalPages ? page < totalPages : myAds.length === limit;

    return (
        <div className={`appShell ${styles.page}`}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className={`softButton ${styles.back}`}>На главную</Link>
                <div className="navCluster">
                    <span className="statusPill" data-tone="green">{user.role}</span>
                    <span className="statusPill" data-tone="orange">{myAds.length} объявлений</span>
                </div>
            </header>

            <section className={`surfacePanel ${styles.profileCard}`}>
                <div className={styles.avatarPlaceholder}>{user.name?.[0] ?? 'U'}</div>
                <div className={styles.info}>
                    <h1>{user.name}</h1>
                    <p>{user.email}</p>
                    <span className={`statusPill ${styles.roleTag}`} data-tone="green">{user.role}</span>
                </div>
            </section>

            <section className={styles.adsSection}>
                <div className={styles.sectionLead}>
                    <h2>Мои объявления</h2>
                    <span className="statusPill">{myAds.length} элементов</span>
                </div>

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
                                { value: '8', label: '8' },
                                { value: '12', label: '12' },
                                { value: '24', label: '24' },
                            ]}
                        />
                    </label>
                </div>

                {myAds.length > 0 ? (
                    <>
                        <div className={cardStyles.grid}>
                            {myAds.map((ad) => {
                                const isWarmTone = ad.deal_type === 'rent' || ad.deal_type === 'free';
                                const previewImageSrc = getPreviewImageSrc(ad);

                                return (
                                    <div key={ad.id} className={`${cardStyles.card} ${styles.cardLink}`}>
                                        <Link href={`/ads/${ad.id}`} className={styles.cardOverlayLink}>
                                            <span className={`statusPill ${styles.statusBadge}`} data-tone={ad.status === 'active' ? 'green' : 'orange'}>
                                                {ad.status}
                                            </span>
                                            <div className={cardStyles.imagePlaceholder}>
                                                <img
                                                    src={previewImageSrc}
                                                    alt={ad.title}
                                                    className={cardStyles.cardImg}
                                                />
                                            </div>

                                            <div className={cardStyles.cardBody}>
                                                <div className={cardStyles.cardTop}>
                                                    <span className={cardStyles.dealType} data-tone={isWarmTone ? 'orange' : 'green'}>
                                                        {dealTypeLabels[ad.deal_type]}
                                                    </span>
                                                    <span className={cardStyles.cardMeta}>{isWarmTone ? '⌂' : '✦'}</span>
                                                </div>
                                                <h3 className={cardStyles.title}>{ad.title}</h3>
                                                <div className={cardStyles.priceRow}>
                                                    <div className={cardStyles.price}>{ad.price} ₽</div>
                                                </div>
                                            </div>
                                        </Link>
                                        <div className={styles.cardActions}>
                                            <Link href={`/ads/${ad.id}/edit`} className="softButton">
                                                Редактировать
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                ) : (
                    <div className="surfacePanel emptyState">
                        <div className="emptyStateBadge">✦</div>
                        <div>
                            <h3>У вас пока нет объявлений</h3>
                            <p className="mutedText">Когда вы разместите первое объявление, оно появится здесь.</p>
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
        </div>
    );
}
