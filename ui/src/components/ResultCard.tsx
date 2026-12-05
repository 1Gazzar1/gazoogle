/* === ResultCard — one printed entry === */
import type { CSSProperties } from "react";
import type { SearchResult } from "../types";
import styles from "./ResultCard.module.css";

interface Props {
    result: SearchResult;
    index: number;
    onOpenGraph?: (id: number, title: string, url: string) => void;
    animate?: boolean;
}

function getDomain(url: string) {
    try {
        return new URL(url).hostname.replace("www.", "");
    } catch {
        return url;
    }
}

const typeLabel: Record<SearchResult["type"], string> = {
    bm25: "BM25",
    embedding: "VECTOR",
    both: "BOTH",
};

export default function ResultCard({
    result,
    index,
    onOpenGraph,
    animate = true,
}: Props) {
    const domain = getDomain(result.url);

    const scores: { label: string; value: string }[] = [];
    if (result.bm25Score !== undefined) {
        scores.push({ label: "BM25", value: result.bm25Score.toFixed(3) });
    }
    if (result.rrfScore !== undefined) {
        scores.push({ label: "RRF", value: result.rrfScore.toFixed(5) });
    }
    if (result.finalScore !== undefined) {
        scores.push({ label: "FINAL", value: result.finalScore.toFixed(5) });
    }
    if (result.backlinkCount !== undefined) {
        scores.push({
            label: "BACKLINKS",
            value: String(result.backlinkCount),
        });
    }
    if (result.backlinkBoost !== undefined) {
        scores.push({
            label: "LINK BOOST",
            value: `${result.backlinkBoost.toFixed(2)}x`,
        });
    }
    if (result.relevanceBoost !== undefined) {
        scores.push({
            label: "REL",
            value: `${result.relevanceBoost.toFixed(2)}x`,
        });
    }

    return (
        <article
            className={`${styles.card} ${animate ? styles.print : ""}`}
            style={{ "--i": index } as CSSProperties}
        >
            <span className={styles.rank} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
            </span>

            <div className={styles.body}>
                <div className={styles.meta}>
                    <span className={styles.domain}>{domain}</span>
                    <span
                        className={`${styles.type} ${styles[`type_${result.type}`]}`}
                    >
                        {typeLabel[result.type]}
                    </span>

                    {onOpenGraph && (
                        <button
                            className={styles.trace}
                            onClick={() =>
                                onOpenGraph(
                                    result.id,
                                    result.title || domain,
                                    result.url,
                                )
                            }
                            aria-label={`View link graph for ${result.title || domain}`}
                        >
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="m12.342 9.316 1.764-3.527" />
                                <path d="m12.59 14.545 2.35 3.759" />
                                <path d="m13.982 12.332 4.03.447" />
                                <path d="M5.414 17.586 8.88 14.12" />
                                <path d="M9.025 9.742 5.317 5.505" />
                                <circle cx="11" cy="12" r="3" />
                                <circle cx="15" cy="4" r="2" />
                                <circle cx="16" cy="20" r="2" />
                                <circle cx="20" cy="13" r="2" />
                                <circle cx="4" cy="19" r="2" />
                                <circle cx="4" cy="4" r="2" />
                            </svg>
                            GRAPH LINK
                        </button>
                    )}
                </div>

                <h2 className={styles.title}>
                    <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.link}
                    >
                        {result.title || domain}
                    </a>
                </h2>

                <p className={styles.url}>{result.url}</p>

                {result.heading && (
                    <p className={styles.snippet}>{result.heading}</p>
                )}

                {result.terms && result.terms.length > 0 && (
                    <div className={styles.terms} aria-label="Matched terms">
                        <span className={styles.termsLabel}>MATCHES</span>
                        {result.terms.slice(0, 6).map((t) => (
                            <span key={t.term} className={styles.term}>
                                {t.term}
                            </span>
                        ))}
                    </div>
                )}

                {scores.length > 0 && (
                    <div className={styles.scores} aria-label="Ranking details">
                        {scores.map((s) => (
                            <span key={s.label} className={styles.score}>
                                {s.label} <strong>{s.value}</strong>
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </article>
    );
}
