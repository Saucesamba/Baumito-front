'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { getUserId } from '@/lib/auth';
import { useNotifications } from '@/context/NotificationContext';
import styles from './users.module.css';

type AdminUser = {
    id: string;
    name?: string;
    email?: string;
    role?: string;
    is_blocked?: boolean;
    created_at?: string;
};

export default function AdminUsersPage() {
    const currentUserId = getUserId();
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');
    const { showToast } = useNotifications();

    const loadUsers = () => {
        setLoading(true);
        api.get('/admin/users')
            .then((res) => {
                const payload = Array.isArray(res.data) ? res.data : res.data.data || [];
                setUsers(payload);
            })
            .catch(() => showToast('Не удалось загрузить пользователей', 'error'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadUsers();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, []);

    const filteredUsers = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        if (!normalized) {
            return users;
        }

        return users.filter((user) =>
            [user.name, user.email, user.role, user.id].some((value) => value?.toLowerCase().includes(normalized))
        );
    }, [query, users]);

    const handleToggleBlock = async (user: AdminUser) => {
        if (user.id === currentUserId) {
            showToast('Нельзя управлять блокировкой собственного аккаунта', 'error');
            return;
        }

        try {
            if (user.is_blocked) {
                await api.patch(`/admin/users/${user.id}/unblock`);
                showToast('Пользователь разблокирован', 'success');
            } else {
                await api.patch(`/admin/users/${user.id}/block`);
                showToast('Пользователь заблокирован', 'success');
            }

            setUsers((prev) =>
                prev.map((item) =>
                    item.id === user.id ? { ...item, is_blocked: !item.is_blocked } : item
                )
            );
        } catch {
            showToast('Не удалось изменить статус пользователя', 'error');
        }
    };

    return (
        <div className={styles.page}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className="softButton">На главную</Link>
                <div className="navCluster">
                    <Link href="/admin/moderation" className="softButton">Модерация</Link>
                    <Link href="/admin/categories" className="softButton">Категории</Link>
                    <span className="statusPill">{filteredUsers.length} пользователей</span>
                </div>
            </header>

            <main className={styles.main}>
                <section className={`surfacePanel ${styles.hero}`}>
                    <div>
                        <h1>Пользователи</h1>
                        <p>Блокировка и разблокировка аккаунтов, просмотр ролей и контактных данных.</p>
                    </div>
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Поиск по имени, email, роли или ID"
                        className={`softInput ${styles.searchInput}`}
                    />
                </section>

                <section className={`surfacePanel ${styles.section}`}>
                    {loading ? (
                        <div className="emptyState">
                            <div className="emptyStateBadge">◌</div>
                            <div>
                                <h3>Загрузка пользователей...</h3>
                                <p className="mutedText">Получаем данные из админского списка.</p>
                            </div>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="emptyState">
                            <div className="emptyStateBadge">◌</div>
                            <div>
                                <h3>Пользователи не найдены</h3>
                                <p className="mutedText">Попробуйте изменить строку поиска.</p>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.list}>
                            {filteredUsers.map((user) => (
                                <article key={user.id} className={styles.card}>
                                    <div className={styles.cardMain}>
                                        <div className={styles.identity}>
                                            <div className={styles.avatar}>{user.name?.[0] ?? user.email?.[0] ?? 'U'}</div>
                                            <div className={styles.identityText}>
                                                <h2>{user.name || 'Без имени'}</h2>
                                                <p>{user.email || 'Email не указан'}</p>
                                            </div>
                                        </div>
                                        <div className={styles.meta}>
                                            <span className="statusPill" data-tone={user.is_blocked ? 'orange' : 'green'}>
                                                {user.is_blocked ? 'Заблокирован' : 'Активен'}
                                            </span>
                                            <span className="statusPill">{user.role || 'user'}</span>
                                        </div>
                                    </div>
                                    <div className={styles.footer}>
                                        <span className={styles.userId}>{user.id}</span>
                                        {user.id !== currentUserId && (
                                            <button
                                                type="button"
                                                className={user.is_blocked ? 'softButton' : 'softButtonAccent'}
                                                onClick={() => handleToggleBlock(user)}
                                            >
                                                {user.is_blocked ? 'Разблокировать' : 'Заблокировать'}
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
