/* === ResultsPage — the GZ-60K printout === */
import { useState, useEffect, useCallback, useRef } from "react";
import type { SearchResponse, ImagesResponse, SearchView } from "../types";
import SearchBar from "../components/SearchBar";
import ResultCard from "../components/ResultCard";
import ImageCard from "../components/ImageCard";
import Pagination from "../components/Pagination";
import styles from "./ResultsPage.module.css";

const API_BASE = "/api";

interface Props {
    initialQuery: string;
    initialPage?: number;
    initialView?: SearchView;
    onSearch: (q: string, page?: number) => void;
    onPageChange: (page: number) => void;
    onViewChange?: (v: SearchView) => void;
    onHome: () => void;
    onOpenGraph: (pageId: number, title: string, url: string) => void;
}

type Status = "idle" | "loading" | "error" | "success";
type Motion = "print" | "turn";

function pad(n: number) {
    return String(n).padStart(2, "0");
}

export default function ResultsPage({
    initialQuery,
    initialPage = 1,
    initialView = "web",
    onSearch,
    onPageChange,
    onViewChange,
    onHome,
    onOpenGraph,
}: Props) {
    const [query, setQuery] = useState(initialQuery);
    const [view, setView] = useState<SearchView>(initialView);
    const [status, setStatus] = useState<Status>("idle");
    const [webData, setWebData] = useState<SearchResponse | null>(null);
    const [imgData, setImgData] = useState<ImagesResponse | null>(null);
    const [error, setError] = useState<string>("");
    const [motion, setMotion] = useState<Motion>("print");

    const prevQuery = useRef(initialQuery);
    const prevPage = useRef(initialPage);
    const prevView = useRef(initialView);
    const forcePrint = useRef(false);

    // Sync state when props change (from URL back/forward navigation)
    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    useEffect(() => {
        setView(initialView);
    }, [initialView]);

    // A new query prints; a page or tab change turns the sheet.
    useEffect(() => {
        if (forcePrint.current) {
            forcePrint.current = false;
            setMotion("print");
        } else if (initialQuery !== prevQuery.current) {
            setMotion("print");
        } else if (
            initialPage !== prevPage.current ||
            initialView !== prevView.current
        ) {
            setMotion("turn");
        }

        prevQuery.current = initialQuery;
        prevPage.current = initialPage;
        prevView.current = initialView;
    }, [initialQuery, initialPage, initialView]);

    const fetchWeb = useCallback(async (q: string, page: number = 1) => {
        if (!q.trim()) return;
        setStatus("loading");
        setError("");
        try {
            const res = await fetch(
                `${API_BASE}/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=10`,
            );
            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Error ${res.status}`);
            }
            const data: SearchResponse = await res.json();
            setWebData(data);
            setStatus("success");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong",
            );
            setStatus("error");
        }
    }, []);

    const fetchImages = useCallback(async (q: string) => {
        if (!q.trim()) return;
        try {
            const res = await fetch(
                `${API_BASE}/images?q=${encodeURIComponent(q)}`,
            );
            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Error ${res.status}`);
            }
            const data: ImagesResponse = await res.json();
            setImgData(data);
        } catch {
            // Images are complementary in web view, don't fail entire page
        }
    }, []);

    // Run search whenever query, page, or view changes from props
    useEffect(() => {
        if (!initialQuery.trim()) return;
        if (view === "web") {
            fetchWeb(initialQuery, initialPage);
            fetchImages(initialQuery);
        } else {
            setStatus("loading");
            setError("");
            fetch(`${API_BASE}/images?q=${encodeURIComponent(initialQuery)}`)
                .then(async (res) => {
                    if (!res.ok)
                        throw new Error(
                            (await res.text()) || `Error ${res.status}`,
                        );
                    return res.json();
                })
                .then((data: ImagesResponse) => {
                    setImgData(data);
                    setStatus("success");
                })
                .catch((err) => {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load images",
                    );
                    setStatus("error");
                });
        }
    }, [initialQuery, initialPage, view, fetchWeb, fetchImages]);

    const handleSearch = (newQ: string) => {
        const trimmed = newQ.trim();
        if (!trimmed) return;
        setQuery(trimmed);
        forcePrint.current = true;
        setMotion("print");

        // If query and page are identical, force refresh
        if (trimmed === initialQuery && initialPage === 1) {
            if (view === "web") {
                fetchWeb(trimmed, 1);
                fetchImages(trimmed);
            } else {
                fetchImages(trimmed);
            }
        } else {
            onSearch(trimmed, 1);
        }
    };

    const handleViewChange = (v: SearchView) => {
        setView(v);
        onViewChange?.(v);
    };

    const handlePageChange = (newPage: number) => {
        const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        onPageChange(newPage);
    };

    const handleRetry = () => {
        if (view === "web") {
            fetchWeb(initialQuery, initialPage);
            fetchImages(initialQuery);
        } else {
            fetchImages(initialQuery);
        }
    };

    const binding =
        initialPage % 2 === 1 ? styles.bindLeft : styles.bindRight;
    const sheetKey = `${initialQuery}|${initialPage}|${view}`;

    const entryCount = (() => {
        if (view === "images") {
            if (status === "success" && imgData) {
                return `${imgData.images.length} FRAME${imgData.images.length === 1 ? "" : "S"}`;
            }
            return status === "loading" ? "DEVELOPING" : "NO RUN";
        }
        if (status === "success" && webData) {
            const total = webData.pagination?.totalResults;
            return total !== undefined
                ? `ABOUT ${total} ENTRIES`
                : `${webData.results.length} ENTRIES`;
        }
        return status === "loading" ? "SEARCHING" : "NO RUN";
    })();

    const runTime = (() => {
        if (view === "images" && status === "success" && imgData) {
            return `${imgData.totalTime} MS`;
        }
        if (view === "web" && status === "success" && webData) {
            return `${webData.durations.totalTime} MS`;
        }
        return "-- MS";
    })();

    return (
        <div className={styles.page}>
            <header className={styles.top}>
                <div className={styles.bar}>
                    <button
                        className={styles.home}
                        onClick={onHome}
                        aria-label="Go to Gazoogle home"
                    >
                        <span className={styles.homeMark} aria-hidden="true" />
                        <span className={styles.homeWord}>gazoogle</span>
                    </button>

                    <div className={styles.searchWrap}>
                        <SearchBar
                            value={query}
                            onChange={setQuery}
                            onSubmit={handleSearch}
                            compact
                        />
                    </div>

                    <span className={styles.modelTag}>GZ-60K</span>
                </div>

                <div className={styles.modeBar}>
                    <nav className={styles.tabs} aria-label="Search type">
                        <button
                            className={`${styles.tab} ${view === "web" ? styles.tabActive : ""}`}
                            onClick={() => handleViewChange("web")}
                            aria-pressed={view === "web"}
                        >
                            WEB
                        </button>
                        <button
                            className={`${styles.tab} ${view === "images" ? styles.tabActive : ""}`}
                            onClick={() => handleViewChange("images")}
                            aria-pressed={view === "images"}
                        >
                            IMAGES
                        </button>
                    </nav>

                    <span className={styles.modeStatus}>
                        SELF-HOSTED / BM25 + VECTOR
                    </span>
                </div>
            </header>

            <main className={styles.main}>
                <div
                    key={sheetKey}
                    className={`${styles.sheet} ${binding} ${motion === "turn" ? styles.turn : ""}`}
                >
                    <div className={styles.binding} aria-hidden="true" />

                    <div className={styles.sheetInner}>
                        <div className={styles.sheetContent}>
                            <div className={styles.sheetHead}>
                                <div className={styles.queryBlock}>
                                    <span className={styles.headLabel}>
                                        {view === "web"
                                            ? "QUERY"
                                            : "IMAGE PROOFS"}
                                    </span>
                                    <span className={styles.queryValue}>
                                        {initialQuery}
                                    </span>
                                </div>
                                <div className={styles.runBlock}>
                                    <span>{entryCount}</span>
                                    <span>{runTime}</span>
                                </div>
                            </div>

                            {status === "success" &&
                                view === "web" &&
                                webData?.corrected && (
                                    <div
                                        className={styles.correction}
                                        role="status"
                                    >
                                        <span
                                            className={styles.correctedStamp}
                                        >
                                            CORRECTED
                                        </span>
                                        Showing results for{" "}
                                        <strong>{webData.q.join(" ")}</strong>
                                    </div>
                                )}

                            {status === "loading" && (
                                <div
                                    className={styles.loading}
                                    aria-live="polite"
                                    aria-label="Loading results"
                                >
                                    {motion === "print" && (
                                        <div
                                            className={styles.printHead}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <p className={styles.loadingLabel}>
                                        <span
                                            className={styles.loadingDot}
                                            aria-hidden="true"
                                        />
                                        {view === "web"
                                            ? "SEARCHING THE INDEX"
                                            : "DEVELOPING PROOFS"}
                                    </p>

                                    <div className={styles.skeletons}>
                                        {Array.from({ length: 5 }).map(
                                            (_, i) => (
                                                <div
                                                    key={i}
                                                    className={
                                                        styles.skeletonGroup
                                                    }
                                                >
                                                    <div
                                                        className={`${styles.skeletonLine} ${styles.skeletonMeta}`}
                                                        style={{
                                                            width: `${24 + (i % 3) * 9}%`,
                                                        }}
                                                    />
                                                    <div
                                                        className={`${styles.skeletonLine} ${styles.skeletonTitle}`}
                                                        style={{
                                                            width: `${62 + (i % 4) * 8}%`,
                                                        }}
                                                    />
                                                    <div
                                                        className={`${styles.skeletonLine} ${styles.skeletonText}`}
                                                        style={{
                                                            width: `${88 - (i % 3) * 7}%`,
                                                        }}
                                                    />
                                                    <div
                                                        className={`${styles.skeletonLine} ${styles.skeletonText}`}
                                                        style={{
                                                            width: `${70 + (i % 2) * 10}%`,
                                                        }}
                                                    />
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                            {status === "error" && (
                                <div className={styles.error} role="alert">
                                    <span className={styles.errorStamp}>
                                        MISFEED
                                    </span>
                                    <h2>The machine didn't answer.</h2>
                                    <p>
                                        The query engine didn't respond. Check
                                        the backend, then try again.
                                    </p>
                                    <pre className={styles.errorDetail}>
                                        {error}
                                    </pre>
                                    <button
                                        className={styles.retryBtn}
                                        onClick={handleRetry}
                                    >
                                        TRY AGAIN
                                    </button>
                                </div>
                            )}

                            {status === "success" &&
                                view === "web" &&
                                webData && (
                                    <div className={styles.webLayout}>
                                        <section
                                            className={styles.webResults}
                                            aria-label="Web search results"
                                        >
                                            {webData.results.length > 0 ? (
                                                <>
                                                    <div
                                                        className={
                                                            styles.resultsList
                                                        }
                                                    >
                                                        {webData.results.map(
                                                            (r, i) => (
                                                                <ResultCard
                                                                    key={r.id}
                                                                    result={r}
                                                                    index={i}
                                                                    animate={
                                                                        motion ===
                                                                        "print"
                                                                    }
                                                                    onOpenGraph={
                                                                        onOpenGraph
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                    </div>

                                                    <Pagination
                                                        currentPage={
                                                            initialPage
                                                        }
                                                        pageSize={
                                                            webData.pagination
                                                                ?.pageSize ?? 10
                                                        }
                                                        total={
                                                            webData.pagination
                                                                ?.totalResults
                                                        }
                                                        hasMore={
                                                            webData.results
                                                                .length ===
                                                            (webData.pagination
                                                                ?.pageSize ?? 10)
                                                        }
                                                        onPageChange={
                                                            handlePageChange
                                                        }
                                                    />
                                                </>
                                            ) : (
                                                <div
                                                    className={styles.empty}
                                                >
                                                    <span
                                                        className={
                                                            styles.emptySeal
                                                        }
                                                        aria-hidden="true"
                                                    />
                                                    <h2>NO ENTRIES ON FILE</h2>
                                                    <p>
                                                        Try fewer or different
                                                        words.
                                                    </p>
                                                </div>
                                            )}
                                        </section>

                                        {imgData &&
                                            imgData.images.length > 0 && (
                                                <aside
                                                    className={
                                                        styles.webImages
                                                    }
                                                    aria-label="Top images"
                                                >
                                                    <div
                                                        className={
                                                            styles.proofHead
                                                        }
                                                    >
                                                        <h3>IMAGE PROOFS</h3>
                                                        <button
                                                            type="button"
                                                            className={
                                                                styles.proofViewAll
                                                            }
                                                            onClick={() =>
                                                                handleViewChange(
                                                                    "images",
                                                                )
                                                            }
                                                        >
                                                            VIEW ALL
                                                        </button>
                                                    </div>

                                                    <div
                                                        className={
                                                            styles.proofStrip
                                                        }
                                                    >
                                                        {imgData.images
                                                            .slice(0, 3)
                                                            .map((img, i) => (
                                                                <ImageCard
                                                                    key={img.id}
                                                                    image={img}
                                                                    index={i}
                                                                    variant="strip"
                                                                />
                                                            ))}
                                                        <div
                                                            className={
                                                                styles.stripFooter
                                                            }
                                                        >
                                                            <span>GZ-60K</span>
                                                            <span>
                                                                IMAGE PROOF
                                                            </span>
                                                        </div>
                                                    </div>
                                                </aside>
                                            )}
                                    </div>
                                )}

                            {status === "success" &&
                                view === "images" &&
                                imgData && (
                                    <section aria-label="Image search results">
                                        {imgData.images.length > 0 ? (
                                            <div
                                                className={styles.imageGrid}
                                            >
                                                {imgData.images.map(
                                                    (img, i) => (
                                                        <ImageCard
                                                            key={img.id}
                                                            image={img}
                                                            index={i}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        ) : (
                                            <div className={styles.empty}>
                                                <span
                                                    className={
                                                        styles.emptySeal
                                                    }
                                                    aria-hidden="true"
                                                />
                                                <h2>NO FRAMES ON FILE</h2>
                                                <p>
                                                    Try a different search
                                                    term.
                                                </p>
                                            </div>
                                        )}
                                    </section>
                                )}
                        </div>

                        <footer className={styles.sheetFooter}>
                            <span>
                                GZ-60K / SELF-HOSTED / 60K+ PAGES / SHEET{" "}
                                {pad(initialPage)}
                            </span>
                            <span
                                className={styles.footerSeal}
                                aria-hidden="true"
                            />
                        </footer>
                    </div>
                </div>
            </main>
        </div>
    );
}
