import styles from "./Pagination.module.css";

interface Props {
    currentPage: number;
    pageSize?: number;
    total?: number;
    hasMore?: boolean;
    onPageChange: (page: number) => void;
}

function pad(n: number) {
    return String(n).padStart(2, "0");
}

export default function Pagination({
    currentPage,
    pageSize = 10,
    total,
    hasMore,
    onPageChange,
}: Props) {
    let totalPages = 1;
    if (total !== undefined) {
        totalPages = Math.max(1, Math.ceil(total / pageSize));
    } else if (hasMore) {
        totalPages = Math.max(currentPage + 1, 10);
    } else {
        totalPages = currentPage;
    }

    if (totalPages <= 1) {
        return null;
    }

    const MAX_VISIBLE_PAGES = 10;
    let startPage = 1;
    let endPage = totalPages;

    if (totalPages > MAX_VISIBLE_PAGES) {
        startPage = Math.max(1, currentPage - 5);
        endPage = Math.min(totalPages, startPage + MAX_VISIBLE_PAGES - 1);
        if (endPage - startPage + 1 < MAX_VISIBLE_PAGES) {
            startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1);
        }
    }

    const pages: number[] = [];
    for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
    }

    const hasPrev = currentPage > 1;
    const hasNext = currentPage < totalPages || (total === undefined && hasMore);

    return (
        <nav
            className={styles.pagination}
            aria-label="Search results pagination"
        >
            <div className={styles.topLine}>
                <span>GZ-60K / RESULTS</span>
                <span>
                    SHEET {pad(currentPage)} / {pad(totalPages)}
                </span>
            </div>

            <div className={styles.row}>
                {hasPrev ? (
                    <button
                        type="button"
                        className={styles.navBtn}
                        onClick={() => onPageChange(currentPage - 1)}
                        aria-label="Previous page"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                        PREV
                    </button>
                ) : (
                    <span className={styles.spacer} />
                )}

                <div className={styles.pageTrack}>
                    {pages.map((p) => {
                        const isActive = p === currentPage;
                        return (
                            <button
                                key={p}
                                type="button"
                                className={`${styles.pageItem} ${isActive ? styles.activePage : ""}`}
                                onClick={() => {
                                    if (!isActive) onPageChange(p);
                                }}
                                disabled={isActive}
                                aria-label={`Page ${p}`}
                                aria-current={isActive ? "page" : undefined}
                            >
                                {pad(p)}
                            </button>
                        );
                    })}
                </div>

                {hasNext ? (
                    <button
                        type="button"
                        className={styles.navBtn}
                        onClick={() => onPageChange(currentPage + 1)}
                        aria-label="Next page"
                    >
                        NEXT
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </button>
                ) : (
                    <span className={styles.spacer} />
                )}
            </div>
        </nav>
    );
}
