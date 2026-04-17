'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useNotifications } from '@/context/NotificationContext';
import styles from './categories.module.css';

type Category = {
    id: number;
    name: string;
    slug: string;
};

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [newName, setNewName] = useState('');
    const [newSlug, setNewSlug] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingName, setEditingName] = useState('');
    const [editingSlug, setEditingSlug] = useState('');
    const { showToast } = useNotifications();

    const loadCategories = () => {
        setLoading(true);
        api.get('/categories')
            .then((res) => setCategories(res.data || []))
            .catch(() => showToast('Не удалось загрузить категории', 'error'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadCategories();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, []);

    const handleCreate = async (event: React.FormEvent) => {
        event.preventDefault();

        try {
            const res = await api.post('/admin/categories', { name: newName, slug: newSlug });
            const created = res.data?.id ? res.data : { id: Date.now(), name: newName, slug: newSlug };
            setCategories((prev) => [...prev, created]);
            setNewName('');
            setNewSlug('');
            showToast('Категория создана', 'success');
        } catch {
            showToast('Не удалось создать категорию', 'error');
        }
    };

    const handleUpdate = async (id: number) => {
        try {
            await api.put(`/admin/categories/${id}`, { name: editingName, slug: editingSlug });
            setCategories((prev) =>
                prev.map((category) =>
                    category.id === id ? { ...category, name: editingName, slug: editingSlug } : category
                )
            );
            setEditingId(null);
            showToast('Категория обновлена', 'success');
        } catch {
            showToast('Не удалось обновить категорию', 'error');
        }
    };

    return (
        <div className={styles.page}>
            <header className={`topBar ${styles.topBar}`}>
                <Link href="/" className="softButton">На главную</Link>
                <div className="navCluster">
                    <Link href="/admin/moderation" className="softButton">Модерация</Link>
                    <Link href="/admin/users" className="softButton">Пользователи</Link>
                    <span className="statusPill">{categories.length} категорий</span>
                </div>
            </header>

            <main className={styles.main}>
                <section className={`surfacePanel ${styles.hero}`}>
                    <div>
                        <h1>Категории</h1>
                        <p>Создание, редактирование и удаление категорий объявлений.</p>
                    </div>
                    <form className={styles.createForm} onSubmit={handleCreate}>
                        <input
                            value={newName}
                            onChange={(event) => setNewName(event.target.value)}
                            placeholder="Название категории"
                            className="softInput"
                            required
                        />
                        <input
                            value={newSlug}
                            onChange={(event) => setNewSlug(event.target.value)}
                            placeholder="slug"
                            className="softInput"
                            required
                        />
                        <button type="submit" className="softButtonAccent">Создать</button>
                    </form>
                </section>

                <section className={`surfacePanel ${styles.section}`}>
                    {loading ? (
                        <div className="emptyState">
                            <div className="emptyStateBadge">◌</div>
                            <div>
                                <h3>Загрузка категорий...</h3>
                                <p className="mutedText">Получаем текущий список категорий.</p>
                            </div>
                        </div>
                    ) : categories.length === 0 ? (
                        <div className="emptyState">
                            <div className="emptyStateBadge">◌</div>
                            <div>
                                <h3>Категорий пока нет</h3>
                                <p className="mutedText">Создайте первую категорию через форму выше.</p>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.list}>
                            {categories.map((category) => {
                                const isEditing = editingId === category.id;

                                return (
                                    <article key={category.id} className={styles.card}>
                                        {isEditing ? (
                                            <div className={styles.editGrid}>
                                                <input
                                                    value={editingName}
                                                    onChange={(event) => setEditingName(event.target.value)}
                                                    className="softInput"
                                                />
                                                <input
                                                    value={editingSlug}
                                                    onChange={(event) => setEditingSlug(event.target.value)}
                                                    className="softInput"
                                                />
                                            </div>
                                        ) : (
                                            <div className={styles.cardMain}>
                                                <div>
                                                    <h2>{category.name}</h2>
                                                    <p>{category.slug}</p>
                                                </div>
                                                <span className="statusPill">ID {category.id}</span>
                                            </div>
                                        )}

                                        <div className={styles.actions}>
                                            {isEditing ? (
                                                <>
                                                    <button type="button" className="softButtonAccent" onClick={() => handleUpdate(category.id)}>
                                                        Сохранить
                                                    </button>
                                                    <button type="button" className="softButtonGhost" onClick={() => setEditingId(null)}>
                                                        Отмена
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="softButton"
                                                        onClick={() => {
                                                            setEditingId(category.id);
                                                            setEditingName(category.name);
                                                            setEditingSlug(category.slug);
                                                        }}
                                                    >
                                                        Редактировать
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
