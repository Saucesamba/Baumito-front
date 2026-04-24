'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import styles from '@/app/ads/create/create.module.css';

type Category = {
    id: number;
    name: string;
    slug: string;
};

type University = {
    id: number;
    name: string;
    domain: string;
    city: string;
};

type DealType = 'sell' | 'rent' | 'exchange' | 'free';

type Option = {
    value: string;
    label: string;
};

type AdPayload = {
    id: string;
    title: string;
    description: string;
    price?: number;
    category_id: number;
    university_id: number;
    location_id?: number;
    deal_type: DealType;
};

const dealTypeOptions: Array<{ value: DealType; label: string }> = [
    { value: 'sell', label: 'Продажа' },
    { value: 'rent', label: 'Аренда' },
    { value: 'exchange', label: 'Обмен' },
    { value: 'free', label: 'Даром' },
];

function CustomSelect({
    label,
    value,
    options,
    placeholder,
    onChange,
}: {
    label: string;
    value: string;
    options: Option[];
    placeholder: string;
    onChange: (value: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const currentOption = options.find((option) => option.value === value);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className={`${styles.selectField} ${open ? styles.selectFieldOpen : ''}`} ref={rootRef}>
            <span className={styles.fieldLabel}>{label}</span>
            <button
                type="button"
                className={`${styles.selectTrigger} ${open ? styles.selectTriggerOpen : ''}`}
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
            >
                <span className={currentOption ? styles.selectValue : styles.selectPlaceholder}>
                    {currentOption ? currentOption.label : placeholder}
                </span>
                <span className={styles.selectChevron}>⌄</span>
            </button>

            {open && (
                <div className={styles.selectMenu}>
                    {options.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            className={`${styles.selectOption} ${option.value === value ? styles.selectOptionActive : ''}`}
                            onClick={() => {
                                onChange(option.value);
                                setOpen(false);
                            }}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function AdEditorForm({
    mode,
    adId,
}: {
    mode: 'create' | 'edit';
    adId?: string;
}) {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [loading, setLoading] = useState(false);
    const [bootLoading, setBootLoading] = useState(mode === 'edit');
    const [categories, setCategories] = useState<Category[]>([]);
    const [universities, setUniversities] = useState<University[]>([]);
    const [images, setImages] = useState<FileList | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        category_id: '',
        university_id: '',
        location_id: '',
        deal_type: 'sell' as DealType,
    });

    useEffect(() => {
        Promise.all([
            api.get('/categories').then((res) => setCategories(res.data)).catch(() => {}),
            api.get('/universities').then((res) => setUniversities(res.data)).catch(() => {}),
        ]).finally(() => {
            if (mode === 'create') {
                setBootLoading(false);
            }
        });
    }, [mode]);

    useEffect(() => {
        if (mode !== 'edit' || !adId) {
            return;
        }

        setBootLoading(true);
        api.get(`/ads/${adId}`)
            .then((res) => {
                const ad: AdPayload = res.data;
                setFormData({
                    title: ad.title ?? '',
                    description: ad.description ?? '',
                    price: ad.price ? String(ad.price) : '',
                    category_id: ad.category_id ? String(ad.category_id) : '',
                    university_id: ad.university_id ? String(ad.university_id) : '',
                    location_id: ad.location_id ? String(ad.location_id) : '',
                    deal_type: ad.deal_type ?? 'sell',
                });
            })
            .catch(() => {
                setError('Не удалось загрузить объявление для редактирования');
            })
            .finally(() => setBootLoading(false));
    }, [adId, mode]);

    const handleFiles = (files: FileList | null) => {
        setImages(files);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const payload = {
                title: formData.title,
                description: formData.description,
                price: formData.price ? Number(formData.price) : 0,
                category_id: Number(formData.category_id),
                university_id: Number(formData.university_id),
                deal_type: formData.deal_type,
                ...(formData.location_id ? { location_id: Number(formData.location_id) } : {}),
            };

            const response = mode === 'create'
                ? await api.post('/ads', payload)
                : await api.put(`/ads/${adId}`, payload);

            const nextAdId = mode === 'create' ? response.data.id : adId;

            if (nextAdId && images?.length) {
                for (let index = 0; index < images.length; index += 1) {
                    const image = images.item(index);
                    if (!image) {
                        continue;
                    }

                    const imageFormData = new FormData();
                    imageFormData.append('image', image);
                    await api.post(`/ads/${nextAdId}/images`, imageFormData);
                }
            }

            router.push(`/ads/${nextAdId}`);
        } catch (err: unknown) {
            const message =
                typeof err === 'object' &&
                err !== null &&
                'response' in err &&
                typeof (err as { response?: { data?: { error?: string } } }).response?.data?.error === 'string'
                    ? ((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? '')
                    : mode === 'create'
                        ? 'Ошибка при создании объявления'
                        : 'Ошибка при обновлении объявления';

            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const categoryOptions = categories.map((category) => ({
        value: String(category.id),
        label: category.name,
    }));

    const universityOptions = universities.map((university) => ({
        value: String(university.id),
        label: university.name,
    }));

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link href={mode === 'edit' && adId ? `/ads/${adId}` : '/'} className="softButton">Назад</Link>
                <Link href="/" className={styles.logo}>CAMPUS</Link>
            </header>

            <div className={styles.card}>
                <h1>{mode === 'create' ? 'Новое объявление' : 'Редактирование объявления'}</h1>
                {error && <div className={styles.error}>{error}</div>}

                {bootLoading ? (
                    <div className={styles.error}>Загрузка формы...</div>
                ) : (
                    <form onSubmit={handleSubmit} className={styles.form}>
                        <label>Название товара</label>
                        <input
                            type="text"
                            placeholder="Например, Учебник по Go"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                        />

                        <CustomSelect
                            label="Категория"
                            value={formData.category_id}
                            options={categoryOptions}
                            placeholder="Выберите категорию"
                            onChange={(value) => setFormData({ ...formData, category_id: value })}
                        />

                        <CustomSelect
                            label="Университет"
                            value={formData.university_id}
                            options={universityOptions}
                            placeholder="Выберите университет"
                            onChange={(value) => setFormData({ ...formData, university_id: value })}
                        />

                        <label>Локация ID</label>
                        <input
                            type="number"
                            placeholder="Необязательно"
                            value={formData.location_id}
                            onChange={(e) => setFormData({ ...formData, location_id: e.target.value })}
                        />

                        <label>Цена (₽)</label>
                        <input
                            type="number"
                            min="0"
                            placeholder="0 для бесплатного объявления"
                            value={formData.price}
                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        />

                        <label>Описание</label>
                        <textarea
                            rows={5}
                            placeholder="Опишите состояние, комплект, особенности..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            required
                        />

                        <CustomSelect
                            label="Тип сделки"
                            value={formData.deal_type}
                            options={dealTypeOptions}
                            placeholder="Выберите тип сделки"
                            onChange={(value) => setFormData({ ...formData, deal_type: value as DealType })}
                        />

                        <div className={styles.uploadField}>
                            <span className={styles.fieldLabel}>
                                {mode === 'create' ? 'Фотографии' : 'Добавить новые фотографии'}
                            </span>
                            <div
                                className={`${styles.uploadDropzone} ${isDragOver ? styles.uploadDropzoneActive : ''}`}
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(event) => {
                                    event.preventDefault();
                                    setIsDragOver(true);
                                }}
                                onDragLeave={() => setIsDragOver(false)}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    setIsDragOver(false);
                                    handleFiles(event.dataTransfer.files);
                                }}
                            >
                                <div className={styles.uploadPlus}>+</div>
                                <div className={styles.uploadTitle}>Добавить фото</div>
                                <p className={styles.uploadHint}>Перетащите изображения сюда или нажмите, чтобы выбрать файлы</p>
                                <span className={styles.uploadMeta}>
                                    {images?.length ? `Выбрано файлов: ${images.length}` : 'PNG, JPG, WEBP'}
                                </span>
                            </div>
                            <input
                                ref={fileInputRef}
                                className={styles.fileInput}
                                type="file"
                                multiple
                                accept="image/*"
                                onChange={(e) => handleFiles(e.target.files)}
                            />
                        </div>

                        <button type="submit" disabled={loading} className={styles.submitBtn}>
                            {loading
                                ? mode === 'create' ? 'Публикация...' : 'Сохранение...'
                                : mode === 'create' ? 'Опубликовать' : 'Сохранить изменения'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
