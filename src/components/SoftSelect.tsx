'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './soft-select.module.css';

export type SoftSelectOption = {
    value: string;
    label: string;
};

export default function SoftSelect({
    value,
    options,
    placeholder,
    onChange,
    className = '',
}: {
    value: string;
    options: SoftSelectOption[];
    placeholder: string;
    onChange: (value: string) => void;
    className?: string;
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
        <div className={`${styles.selectField} ${open ? styles.selectFieldOpen : ''} ${className}`} ref={rootRef}>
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
