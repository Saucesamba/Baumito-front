'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import styles from '../auth.module.css';
import Link from 'next/link';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await api.post('/auth/login', { email, password });

            // СОХРАНЯЕМ ОБА ЗНАЧЕНИЯ
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('role', res.data.role);

            router.push('/');
        } catch (err) {
            setError('Неверный логин или пароль');
        }
    };

    return (
        <div className={styles.authContainer}>
        <div className={styles.authCard}>
        <h1 className={styles.title}>Вход</h1>
    {error && <div className={styles.error}>{error}</div>}
        <form onSubmit={handleLogin}>
    <div className={styles.formGroup}>
    <label className={styles.label}>Email</label>
        <input
        type="email"
        className={styles.input}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        />
        </div>
        <div className={styles.formGroup}>
    <label className={styles.label}>Пароль</label>
        <input
        type="password"
        className={styles.input}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        />
        </div>
        <button type="submit" className={styles.button}>Войти</button>
        </form>
        <p className={styles.switchText}>
        Нет аккаунта? <Link href="/register" className={styles.link}>Зарегистрироваться</Link>
        </p>
        </div>
        </div>
    );
    }