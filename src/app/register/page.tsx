'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import styles from '../auth.module.css';
import Link from 'next/link';

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            await api.post('/auth/register', formData);
            const loginRes = await api.post('/auth/login', {
                email: formData.email,
                password: formData.password,
            });

            localStorage.setItem('token', loginRes.data.token);
            router.push('/');
        } catch {
            setError('Ошибка при регистрации. Возможно, email уже занят.');
        }
    };

    return (
        <div className={styles.authContainer}>
            <div className={styles.authCard}>
                <h1 className={styles.title}>Регистрация</h1>
                {error && <div className={styles.error}>{error}</div>}
                <form onSubmit={handleRegister}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Имя</label>
                        <input
                            type="text"
                            className={styles.input}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Email</label>
                        <input
                            type="email"
                            className={styles.input}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Пароль (минимум 6 символов)</label>
                        <input
                            type="password"
                            className={styles.input}
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                            required
                            minLength={6}
                        />
                    </div>
                    <button type="submit" className={styles.button}>Создать аккаунт</button>
                </form>
                <p className={styles.switchText}>
                    Уже есть аккаунт? <Link href="/login" className={styles.link}>Войти</Link>
                </p>
            </div>
        </div>
    );
}
