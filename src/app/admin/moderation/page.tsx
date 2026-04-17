'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { getUserId } from '@/lib/auth';
import { useNotifications } from '@/context/NotificationContext';
import SoftSelect from '@/components/SoftSelect';
import styles from './moderation.module.css';

type DealType = 'sell' | 'rent' | 'exchange' | 'free';

type Ad = {
    id: string;
    user_id: string;
    title: string;
    description: string;
    price: number;
    deal_type: DealType;
    status?: string;
    created_at?: string;
};

type Report = {
    id: string;
    ad_id: string;
    reason: string;
    status: string;
};

type ReportedAdGroup = {
    ad: Ad;
    reports: Report[];
};

type AdminUser = {
    id: string;
    is_blocked?: boolean;
};

const dealTypeLabels: Record<DealType, string> = {
    sell: 'Продажа',
    rent: 'Аренда',
    exchange: 'Обмен',
    free: 'Даром',
};

export default function AdminModerationPage() {
    const currentUserId = getUserId();
    const [ads, setAds] = useState<Ad[]>([]);
    const [reportedAds, setReportedAds] = useState<ReportedAdGroup[]>([]);
    const [blockedAds, setBlockedAds] = useState<ReportedAdGroup[]>([]);
    const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [moderationTotal, setModerationTotal] = useState<number | null>(null);
    const [reportedTotal, setReportedTotal] = useState<number | null>(null);
    const { showToast } = useNotifications();

    const matchesDate = (date?: string) => {
        if (!date) {
            return !dateFrom && !dateTo;
        }

        const value = new Date(date).getTime();
        const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
        const to = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;

        if (from && value < from) {
            return false;
        }

        if (to && value > to) {
            return false;
        }

        return true;
    };

    const loadData = () => {
        setLoading(true);

        Promise.all([
            api.get('/admin/moderation', { params: { page, limit } }),
            api.get('/admin/reported-ads', { params: { page, limit } }),
            api.get('/admin/users'),
        ])
            .then(([moderationRes, reportsRes, usersRes]) => {
                const usersPayload = Array.isArray(usersRes.data) ? usersRes.data : usersRes.data.data || [];
                const serverBlockedUserIds = usersPayload
                    .filter((user: AdminUser) => user.is_blocked)
                    .map((user: AdminUser) => user.id);
                const allReportedAds = (reportsRes.data.data || []).filter(
                    (item: ReportedAdGroup) => !serverBlockedUserIds.includes(item.ad.user_id)
                );
                const moderationAds = (moderationRes.data.data || []).filter(
                    (ad: Ad) => ad.status === 'moderating' && !serverBlockedUserIds.includes(ad.user_id)
                );

                const filteredReportedAds = allReportedAds.filter(
                    (item: ReportedAdGroup) =>
                        item.ad.status === 'moderating' ||
                        item.reports.some((report) => report.status !== 'processed')
                );

                const rejectedReportedAds = allReportedAds.filter(
                    (item: ReportedAdGroup) => item.ad.status === 'rejected'
                );

                setAds(moderationAds);
                setReportedAds(filteredReportedAds);
                setBlockedAds(rejectedReportedAds);
                setBlockedUserIds(serverBlockedUserIds);
                setModerationTotal(typeof moderationRes.data.total === 'number' ? moderationRes.data.total : null);
                setReportedTotal(typeof reportsRes.data.total === 'number' ? reportsRes.data.total : null);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadData();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [limit, page]);

    const handleAction = async (id: string, status: 'active' | 'rejected') => {
        try {
            const moderationAd = ads.find((ad) => ad.id === id);
            const reportedAd = reportedAds.find((item) => item.ad.id === id);

            await api.patch(`/admin/ads/${id}/status`, {
                status,
                reason: 'Проверено модератором',
            });

            setAds((prev) => prev.filter((ad) => ad.id !== id));
            setReportedAds((prev) => prev.filter((item) => item.ad.id !== id));
            if (status === 'rejected') {
                const nextBlockedItem =
                    reportedAd ||
                    (moderationAd
                        ? {
                            ad: { ...moderationAd, status: 'rejected' },
                            reports: [],
                        }
                        : null);

                if (nextBlockedItem) {
                    setBlockedAds((prev) => {
                        if (prev.some((item) => item.ad.id === id)) {
                            return prev;
                        }

                        return [...prev, nextBlockedItem];
                    });
                }
            } else {
                setBlockedAds((prev) => prev.filter((item) => item.ad.id !== id));
            }
            showToast(status === 'active' ? 'Объявление одобрено' : 'Объявление отклонено', 'success');
        } catch {
            showToast('Ошибка при модерации', 'error');
        }
    };

    const handleBlockUser = async (userId: string) => {
        try {
            await api.patch(`/admin/users/${userId}/block`);

            setBlockedUserIds((prev) => [...new Set([...prev, userId])]);

            setAds((prev) => prev.filter((ad) => ad.user_id !== userId));
            setReportedAds((prev) => prev.filter((item) => item.ad.user_id !== userId));
            setBlockedAds((prev) => prev.filter((item) => item.ad.user_id !== userId));

            showToast('Пользователь заблокирован', 'success');
        } catch {
            showToast('Ошибка при блокировке пользователя', 'error');
        }
    };

    const visibleAds = ads.filter((ad) => matchesDate(ad.created_at));
    const visibleReportedAds = reportedAds.filter(({ ad }) => matchesDate(ad.created_at));
    const visibleBlockedAds = blockedAds.filter(({ ad }) => matchesDate(ad.created_at));
    const knownTotal = [moderationTotal, reportedTotal].filter((value): value is number => value !== null);
    const totalPages = knownTotal.length > 0 ? Math.max(1, Math.ceil(Math.max(...knownTotal) / limit)) : null;
    const visibleMax = Math.max(visibleAds.length, visibleReportedAds.length, visibleBlockedAds.length);
    const canGoNext = totalPages ? page < totalPages : visibleMax === limit;

    return (
        <div className={styles.page}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className="softButton">На главную</Link>
                <div className="navCluster">
                    <Link href="/admin/users" className="softButton">Пользователи</Link>
                    <Link href="/admin/categories" className="softButton">Категории</Link>
                    <span className="statusPill" data-tone="green">{visibleAds.length} на модерации</span>
                    <span className="statusPill" data-tone="orange">{visibleReportedAds.length} с жалобами</span>
                    <span className="statusPill">{visibleBlockedAds.length} заблокировано</span>
                    <span className="statusPill">{blockedUserIds.length} пользователей заблокировано</span>
                    <span className="statusPill">Страница {page}</span>
                </div>
            </header>

            <main className={styles.main}>
                <section className={`surfacePanel ${styles.introCard}`}>
                    <div>
                        <h1>Админка</h1>
                        <p>Проверка новых объявлений и разбор жалоб пользователей.</p>
                    </div>
                    <div className={styles.filters}>
                        <label className={styles.filterField}>
                            <span>С даты</span>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(event) => setDateFrom(event.target.value)}
                            />
                        </label>
                        <label className={styles.filterField}>
                            <span>По дату</span>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(event) => setDateTo(event.target.value)}
                            />
                        </label>
                        <label className={styles.filterField}>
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
                                    { value: '10', label: '10' },
                                    { value: '20', label: '20' },
                                    { value: '50', label: '50' },
                                ]}
                            />
                        </label>
                    </div>
                </section>

                {loading ? (
                    <div className="surfacePanel emptyState">
                        <div className="emptyStateBadge">◌</div>
                        <div>
                            <h3>Загрузка админ-панели...</h3>
                            <p className="mutedText">Получаем объявления на модерации и список жалоб.</p>
                        </div>
                    </div>
                ) : (
                    <div className={styles.sections}>
                        <section className={`surfacePanel ${styles.sectionCard}`}>
                            <div className={styles.sectionHead}>
                                <h2>Объявления на проверке</h2>
                                <span className="statusPill">{visibleAds.length}</span>
                            </div>

                            <div className={styles.list}>
                                {visibleAds.length === 0 ? (
                                    <div className={styles.emptyBlock}>
                                        <p>Новых объявлений на модерации пока нет.</p>
                                    </div>
                                ) : (
                                    visibleAds.map((ad) => (
                                        <article key={ad.id} className={styles.item}>
                                            <div className={styles.info}>
                                                <div className={styles.itemTop}>
                                                    <h3>{ad.title}</h3>
                                                    <span className="statusPill" data-tone="green">
                                                        {dealTypeLabels[ad.deal_type]}
                                                    </span>
                                                </div>
                                                <p>{ad.description}</p>
                                                <strong>{ad.price} ₽</strong>
                                            </div>

                                            <div className={styles.actions}>
                                                <Link href={`/ads/${ad.id}`} className={styles.viewLink}>
                                                    Открыть
                                                </Link>
                                                {ad.user_id !== currentUserId && (
                                                    <button
                                                        onClick={() => handleBlockUser(ad.user_id)}
                                                        className={styles.blockBtn}
                                                    >
                                                        Забанить продавца
                                                    </button>
                                                )}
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
                                        </article>
                                    ))
                                )}
                            </div>
                        </section>

                        <section className={`surfacePanel ${styles.sectionCard}`}>
                            <div className={styles.sectionHead}>
                                <h2>Объявления с жалобами</h2>
                                <span className="statusPill" data-tone="orange">{visibleReportedAds.length}</span>
                            </div>

                            <div className={styles.list}>
                                {visibleReportedAds.length === 0 ? (
                                    <div className={styles.emptyBlock}>
                                        <p>Жалоб на объявления пока нет.</p>
                                    </div>
                                ) : (
                                    visibleReportedAds.map(({ ad, reports }) => (
                                        <article key={ad.id} className={styles.reportItem}>
                                            <div className={styles.info}>
                                                <div className={styles.itemTop}>
                                                    <h3>{ad.title}</h3>
                                                    <span className="statusPill" data-tone="orange">
                                                        {reports.length} жалоб
                                                    </span>
                                                </div>
                                                <p>{ad.description}</p>
                                                <div className={styles.metaRow}>
                                                    <strong>{ad.price} ₽</strong>
                                                    <span className="statusPill">
                                                        {dealTypeLabels[ad.deal_type]}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className={styles.reportsList}>
                                                {reports.map((report) => (
                                                    <div key={report.id} className={styles.reportBadge}>
                                                        <span className={styles.reportReason}>{report.reason}</span>
                                                        <span className={styles.reportStatus}>{report.status}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className={styles.actions}>
                                                <Link href={`/ads/${ad.id}`} className={styles.viewLink}>
                                                    Открыть
                                                </Link>
                                                {ad.user_id !== currentUserId && (
                                                    <button
                                                        onClick={() => handleBlockUser(ad.user_id)}
                                                        className={styles.blockBtn}
                                                    >
                                                        Забанить продавца
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleAction(ad.id, 'active')}
                                                    className={styles.approveBtn}
                                                >
                                                    Оставить активным
                                                </button>
                                                <button
                                                    onClick={() => handleAction(ad.id, 'rejected')}
                                                    className={styles.rejectBtn}
                                                >
                                                    Снять объявление
                                                </button>
                                            </div>
                                        </article>
                                    ))
                                )}
                            </div>
                        </section>

                        <section className={`surfacePanel ${styles.sectionCard}`}>
                            <div className={styles.sectionHead}>
                                <h2>Заблокированные объявления</h2>
                                <span className="statusPill">{visibleBlockedAds.length}</span>
                            </div>

                            <div className={styles.blockedGrid}>
                                {visibleBlockedAds.length === 0 ? (
                                    <div className={styles.emptyBlock}>
                                        <p>Заблокированных объявлений пока нет.</p>
                                    </div>
                                ) : (
                                    visibleBlockedAds.map(({ ad, reports }) => (
                                        <article key={ad.id} className={styles.blockedTile}>
                                            <div className={styles.blockedTop}>
                                                <h3>{ad.title}</h3>
                                                <strong>{ad.price} ₽</strong>
                                            </div>
                                            <div className={styles.blockedMeta}>
                                                <span>{dealTypeLabels[ad.deal_type]}</span>
                                                {reports.length > 0 && <span>{reports.length} жалоб</span>}
                                                {ad.created_at && (
                                                    <span>{new Date(ad.created_at).toLocaleDateString('ru-RU')}</span>
                                                )}
                                            </div>
                                                <div className={styles.blockedActions}>
                                                    <Link href={`/ads/${ad.id}`} className={styles.viewLink}>
                                                        Открыть
                                                    </Link>
                                                    {ad.user_id !== currentUserId && (
                                                        <button
                                                            onClick={() => handleBlockUser(ad.user_id)}
                                                            className={styles.blockBtn}
                                                        >
                                                            Забанить продавца
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleAction(ad.id, 'active')}
                                                        className={styles.approveBtn}
                                                    >
                                                    Восстановить
                                                </button>
                                            </div>
                                        </article>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>
                )}

                {(page > 1 || canGoNext) && !loading && (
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
                )}
            </main>
        </div>
    );
}
