'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import styles from './create.module.css';
import Link from 'next/link';

export default function CreateAdPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [universities, setUniversities] = useState([]);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        category_id: '',
        university_id: '',
        deal_type: 'sell',
    });
    const [image, setImage] = useState<File | null>(null);

    // Загружаем справочники при входе на страницу
    useEffect(() => {
        // Если у тебя еще нет этих ручек на бэкенде,
        // пока можно захардкодить ID=1 в форме ниже
        api.get('/categories').then(res => setCategories(res.data)).catch(() => {});
        api.get('/universities').then(res => setUniversities(res.data)).catch(() => {});
    }, []);
    const [images, setImages] = useState<FileList | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Создаем само объявление (JSON)
            const adRes = await api.post('/ads', {
                ...formData,
                price: Number(formData.price),
                category_id: Number(formData.category_id) || 1,
                university_id: Number(formData.university_id) || 1,
            });

            const adId = adRes.data.id;

            // 2. ГРУЗИМ ВСЕ ВЫБРАННЫЕ ФОТО
            if (images) {
                // Проходим циклом по всем файлам
                for (let i = 0; i < images.length; i++) {
                    const formData = new FormData();
                    formData.append('image', images[i]);
                    await api.post(`/ads/${adId}/images`, formData);
                }
            }

            alert("Объявление успешно создано!");
            router.push('/'); // Возвращаемся на главную
        } catch (err: any) {
            console.error(err);
            alert("Ошибка при создании: " + (err.response?.data?.error || "проверьте поля"));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href="/" className={styles.logo}>CAMPUS</Link>
            </header>

            <div className={styles.card}>
                <h1>Новое объявление</h1>
                <form onSubmit={handleSubmit} className={styles.form}>
                    <label>Название товара</label>
                    <input
                        type="text"
                        placeholder="Например, Учебник по Go"
                        onChange={e => setFormData({...formData, title: e.target.value})}
                        required
                    />

                    <label>Категория</label>
                    <select onChange={e => setFormData({...formData, category_id: e.target.value})} required>
                        <option value="">Выберите категорию</option>
                        <option value="1">Учебники и книги</option>
                        <option value="2">Электроника</option>
                        <option value="3">Бытовая техника</option>
                    </select>

                    <label>Цена (₽)</label>
                    <input
                        type="number"
                        placeholder="0 для 'Даром'"
                        onChange={e => setFormData({...formData, price: e.target.value})}
                        required
                    />

                    <label>Описание</label>
                    <textarea
                        rows={5}
                        placeholder="Опишите состояние, комплект..."
                        onChange={e => setFormData({...formData, description: e.target.value})}
                        required
                    />

                    <label>Фотографии (можно несколько)</label>
                    <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={e => setImages(e.target.files)}
                    />

                    <div className={styles.dealGroup}>
                        <label>Тип сделки:</label>
                        <select onChange={e => setFormData({...formData, deal_type: e.target.value})}>
                            <option value="sell">Продажа</option>
                            <option value="rent">Аренда</option>
                            <option value="free">Даром</option>
                        </select>
                    </div>

                    <button type="submit" disabled={loading} className={styles.submitBtn}>
                        {loading ? 'Публикация...' : 'Опубликовать'}
                    </button>
                </form>
            </div>
        </div>
    );
}