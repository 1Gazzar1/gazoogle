/* === SearchBar — machine feed slot === */
import { useRef, useEffect } from "react";
import styles from "./SearchBar.module.css";

interface Props {
    value: string;
    onChange: (v: string) => void;
    onSubmit: (v: string) => void;
    autoFocus?: boolean;
    compact?: boolean;
}

export default function SearchBar({
    value,
    onChange,
    onSubmit,
    autoFocus,
    compact,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if (e.key === "/" && document.activeElement !== inputRef.current) {
                const target = e.target as HTMLElement | null;
                const isInput =
                    target instanceof HTMLInputElement ||
                    target instanceof HTMLTextAreaElement ||
                    target?.isContentEditable;
                if (!isInput) {
                    e.preventDefault();
                    inputRef.current?.focus();
                    inputRef.current?.select();
                }
            }
        };

        window.addEventListener("keydown", handleGlobalKeyDown);
        return () => window.removeEventListener("keydown", handleGlobalKeyDown);
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (value.trim()) onSubmit(value.trim());
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className={`${styles.form} ${compact ? styles.compact : ""}`}
            role="search"
            aria-label="Gazoogle search"
        >
            <div className={styles.wrapper}>
                <span className={styles.prompt} aria-hidden="true">
                    &gt;
                </span>

                <input
                    ref={inputRef}
                    id="search-input"
                    type="search"
                    className={styles.input}
                    placeholder="gazoogle it"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus={autoFocus}
                    autoComplete="off"
                    spellCheck="false"
                    aria-label="Search query"
                    aria-keyshortcuts="/"
                />

                {!value && (
                    <button
                        type="button"
                        className={styles.slashHint}
                        onClick={() => {
                            inputRef.current?.focus();
                            inputRef.current?.select();
                        }}
                        title="Press / to search"
                        aria-label="Focus search input"
                    >
                        /
                    </button>
                )}

                {value && (
                    <button
                        type="button"
                        className={styles.clear}
                        onClick={() => {
                            onChange("");
                            inputRef.current?.focus();
                        }}
                        aria-label="Clear search"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                )}

                <button
                    type="submit"
                    className={styles.submit}
                    aria-label="Submit search"
                >
                    SEARCH
                </button>
            </div>
        </form>
    );
}
