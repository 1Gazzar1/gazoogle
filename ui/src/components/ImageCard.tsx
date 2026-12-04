/* === ImageCard — a photo proof === */
import type { CSSProperties } from "react";
import type { ImageResult } from "../types";
import styles from "./ImageCard.module.css";

interface Props {
    image: ImageResult;
    index: number;
    variant?: "grid" | "strip";
}

const PLACEHOLDER =
    "data:image/svg+xml," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
            <rect width="240" height="240" fill="#191a1d"/>
            <rect x="28" y="28" width="184" height="184" fill="none" stroke="#3a3b40" stroke-width="1"/>
            <circle cx="96" cy="96" r="12" fill="none" stroke="#a9aaa2" stroke-width="1.5"/>
            <path d="M52 176l48-48 34 34 22-22 32 36" fill="none" stroke="#a9aaa2" stroke-width="1.5"/>
            <text x="120" y="216" text-anchor="middle" font-family="monospace" font-size="9" letter-spacing="2" fill="#74756e">NO SIGNAL</text>
        </svg>`,
    );

export default function ImageCard({ image, index, variant = "grid" }: Props) {
    return (
        <a
            href={image.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.card} ${variant === "strip" ? styles.stripCard : styles.gridCard}`}
            style={{ "--i": index } as CSSProperties}
            aria-label={image.altText || "Image result"}
        >
            <div className={styles.imgWrapper}>
                <img
                    src={image.url}
                    alt={image.altText}
                    className={styles.img}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                        const img = e.currentTarget as HTMLImageElement;
                        if (img.src !== PLACEHOLDER) img.src = PLACEHOLDER;
                    }}
                />
                <span className={styles.frameNo} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                </span>
            </div>

            <p className={styles.caption}>{image.altText || "UNTITLED"}</p>
        </a>
    );
}
