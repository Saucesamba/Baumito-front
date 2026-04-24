'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api, { isGeneratedPlaceholderUrl, resolveMediaUrl } from '@/lib/api';
import { getUserRole } from '@/lib/auth';
import { useNotifications } from '@/context/NotificationContext';
import SoftSelect from '@/components/SoftSelect';
import styles from './page.module.css';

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
    status?: string;
    main_image?: string | null;
    images?: AdImage[];
};

type AdsResponse = {
    data: Ad[];
    page?: number;
    limit?: number;
    total?: number;
};

type Category = {
    id: number;
    name: string;
};

type University = {
    id: number;
    name: string;
};

type MeResponse = {
    is_blocked?: boolean;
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

export default function Home() {
    const [ads, setAds] = useState<Ad[]>([]);
    const [loading, setLoading] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [role, setRole] = useState<string | null>(null);
    const [isBlocked, setIsBlocked] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState<number | null>(null);
    const [limit, setLimit] = useState(20);
    const [categories, setCategories] = useState<Category[]>([]);
    const [universities, setUniversities] = useState<University[]>([]);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [universityId, setUniversityId] = useState('');
    const { unreadCount } = useNotifications();

    useEffect(() => {
        setIsLoggedIn(Boolean(localStorage.getItem('token')));
        setRole(getUserRole());
    }, []);

    useEffect(() => {
        api.get('/categories').then((res) => setCategories(res.data || [])).catch(() => {});
        api.get('/universities').then((res) => setUniversities(res.data || [])).catch(() => {});
    }, []);

    useEffect(() => {
        if (!isLoggedIn) {
            setIsBlocked(false);
            return;
        }

        api.get('/me')
            .then((res) => {
                const response: MeResponse = res.data;
                setIsBlocked(Boolean(response.is_blocked));
            })
            .catch(() => {
                setIsBlocked(false);
            });
    }, [isLoggedIn]);

    useEffect(() => {
        setLoading(true);
        api.get('/ads', {
            params: {
                page,
                limit,
                ...(search ? { search } : {}),
                ...(categoryId ? { category_id: Number(categoryId) } : {}),
                ...(universityId ? { university_id: Number(universityId) } : {}),
            },
        })
            .then((res) => {
                const response: AdsResponse = res.data;
                const filteredAds = (response.data || []).filter((ad: Ad) => ad.status === 'active');
                setAds(filteredAds);
                setTotal(typeof response.total === 'number' ? response.total : null);
            })
            .catch((err) => {
                console.error('Ошибка загрузки:', err);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [categoryId, limit, page, search, universityId]);

    const handleLogout = () => {
        localStorage.clear();
        window.location.reload();
    };

    const totalPages = total ? Math.ceil(total / limit) : null;
    const canGoNext = totalPages ? page < totalPages : ads.length === limit;

    return (
        <div className={`appShell ${styles.page}`}>
            <header className={`topBar ${styles.topBar}`}>
                <div className={styles.logoWrap}>
                    <Link href="/" className={styles.logo}>
                        <span className="brandMark">Campus</span>
                        <span className={styles.logoText}>
                            <span className={styles.logoTitle}>Marketplace</span>
                            <span className={styles.logoSubtitle}>Объявления для кампуса</span>
                        </span>
                    </Link>
                </div>

                <nav className="navCluster" aria-label="Основная навигация">
                    {isLoggedIn ? (
                        <>
                            {!isBlocked && (
                                <>
                                    {role === 'admin' && (
                                        <Link href="/admin/moderation" className="softButton">
                                            Админка
                                        </Link>
                                    )}
                                    <Link href="/favorites" className="softButton">Избранное</Link>
                                    <Link href="/chats" className={`softButton ${styles.navLink}`}>
                                        Сообщения
                                        {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
                                    </Link>
                                    <Link href="/profile" className="softButton">Профиль</Link>
                                    <Link href="/ads/create" className="softButtonAccent">Подать объявление</Link>
                                </>
                            )}
                            <button onClick={handleLogout} className={`softButtonGhost ${styles.logoutBtn}`}>Выход</button>
                        </>
                    ) : (
                        <>
                            <Link href="/login" className="softButton">Вход</Link>
                            <Link href="/register" className="softButtonAccent">Регистрация</Link>
                        </>
                    )}
                </nav>
            </header>

            <main className={styles.main}>
                <section className={`surfacePanel ${styles.introCard}`}>
                    <div className={styles.introCopy}>
                        <span className={styles.eyebrow}>Campus marketplace</span>
                        <h1>Каталог объявлений кампуса</h1>
                        <p>Покупка, аренда и коммуникация в одном строгом и понятном интерфейсе.</p>
                    </div>
                    <div className={styles.introMeta}>
                        <div className={styles.introMetric}>
                            <span className={styles.introMetricLabel}>Активных позиций</span>
                            <strong>{total ?? ads.length}</strong>
                        </div>
                        <div className={styles.introMetric}>
                            <span className={styles.introMetricLabel}>Текущая страница</span>
                            <strong>{page}</strong>
                        </div>
                    </div>
                </section>

                <section className={styles.catalogSection}>
                    <form
                        className={styles.filterBar}
                        onSubmit={(event) => {
                            event.preventDefault();
                            setPage(1);
                            setSearch(searchInput.trim());
                        }}
                    >
                        <input
                            type="search"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                            placeholder="Поиск по объявлениям"
                            className={`softInput ${styles.searchInput}`}
                        />
                        <SoftSelect
                            value={categoryId}
                            onChange={(value) => {
                                setPage(1);
                                setCategoryId(value);
                            }}
                            placeholder="Все категории"
                            className={styles.filterSelect}
                            options={[
                                { value: '', label: 'Все категории' },
                                ...categories.map((category) => ({
                                    value: String(category.id),
                                    label: category.name,
                                })),
                            ]}
                        />
                        <SoftSelect
                            value={universityId}
                            onChange={(value) => {
                                setPage(1);
                                setUniversityId(value);
                            }}
                            placeholder="Все университеты"
                            className={styles.filterSelect}
                            options={[
                                { value: '', label: 'Все университеты' },
                                ...universities.map((university) => ({
                                    value: String(university.id),
                                    label: university.name,
                                })),
                            ]}
                        />
                        <button type="submit" className="softButtonAccent">Найти</button>
                        <button
                            type="button"
                            className="softButtonGhost"
                            onClick={() => {
                                setSearchInput('');
                                setSearch('');
                                setCategoryId('');
                                setUniversityId('');
                                setPage(1);
                            }}
                        >
                            Сбросить
                        </button>
                    </form>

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
                        <div className={`surfacePanel ${styles.loader}`}>Загрузка объявлений...</div>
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
                                                </div>

                                                <h3 className={styles.title}>{ad.title}</h3>

                                                <div className={styles.priceRow}>
                                                    <div className={styles.price}>{ad.price.toLocaleString()} ₽</div>
                                                </div>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className={`surfacePanel emptyState ${styles.emptyCatalog}`}>
                            <div className="emptyStateBadge">◌</div>
                            <div>
                                <h3>Каталог пока пуст</h3>
                                <p className="mutedText">Когда появятся объявления, они отобразятся здесь.</p>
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
