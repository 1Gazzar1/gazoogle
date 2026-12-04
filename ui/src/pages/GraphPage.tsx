import { useEffect, useRef, useState, useMemo } from "react";
import styles from "./GraphPage.module.css";
import ForceGraph2D from "react-force-graph-2d";

const API_BASE = "/api";

interface Props {
    pageId: number;
    pageTitle?: string;
    pageUrl?: string;
    onBack: () => void;
}

interface LinkRow {
    fromPageId: number;
    toPageId: number;
    url: string;
    title: string | null;
}

interface LinksData {
    backlinks: LinkRow[];
    forwardlinks: LinkRow[];
}

function escapeHtml(value: string) {
    return value.replace(
        /[&<>"']/g,
        (c) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[c] ?? c,
    );
}

export default function GraphPage({
    pageId,
    pageTitle,
    pageUrl,
    onBack,
}: Props) {
    const [data, setData] = useState<LinksData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const graphContainerRef = useRef<HTMLDivElement>(null);

    const palette = useMemo(() => {
        const computed = window.getComputedStyle(document.documentElement);
        const read = (name: string, fallback: string) =>
            computed.getPropertyValue(name).trim() || fallback;
        return {
            signal: read("--signal", "#d6402f"),
            link: read("--link", "#1e4e9c"),
            violet: read("--link-visited", "#5b3f8c"),
            cream: read("--machine-text", "#e9eae3"),
        };
    }, []);

    useEffect(() => {
        if (!pageId) return;
        setLoading(true);
        setError("");
        setData(null);

        fetch(`${API_BASE}/links/${pageId}`)
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load links");
                return res.json();
            })
            .then((d) => {
                setData(d);
                setLoading(false);
            })
            .catch((e) => {
                setError(e.message);
                setLoading(false);
            });
    }, [pageId]);

    useEffect(() => {
        if (graphContainerRef.current) {
            const observer = new ResizeObserver((entries) => {
                if (entries[0]) {
                    setDimensions({
                        width: entries[0].contentRect.width,
                        height: entries[0].contentRect.height,
                    });
                }
            });
            observer.observe(graphContainerRef.current);
            return () => observer.disconnect();
        }
    }, [data]);

    const graphData = useMemo(() => {
        if (!data || pageId === null) return { nodes: [], links: [] };

        // The graph library auto-zooms by 4 / cbrt(nodeCount); account for it
        // and squash the radial layout horizontally so labels stay on screen.
        const nodeCount =
            1 + data.backlinks.length + data.forwardlinks.length;
        const autoZoom = 4 / Math.cbrt(nodeCount);
        const viewportWidth = dimensions.width || window.innerWidth;
        const targetX = viewportWidth / 2 - 90;
        const xScale = Math.min(1, targetX / (310 * autoZoom));
        const yScale = xScale < 1 ? 0.85 : 1;

        const nodes = new Map<number, any>();
        const links: any[] = [];

        nodes.set(pageId, {
            id: pageId,
            name: pageTitle || "Current Page",
            url: pageUrl || "Current Page",
            kind: "current",
            val: 8,
            color: palette.signal,
            fx: 0,
            fy: 0,
        });

        const spanRad = 170 * (Math.PI / 180);

        const numBack = data.backlinks.length;
        data.backlinks.forEach((link, i) => {
            let angle = Math.PI;
            if (numBack > 1) {
                angle =
                    Math.PI -
                    spanRad / 2 +
                    (spanRad * i) / (numBack - 1);
            }
            const radius = 150 + (i % 5) * 40;

            if (!nodes.has(link.fromPageId)) {
                nodes.set(link.fromPageId, {
                    id: link.fromPageId,
                    name: link.title || "Not Indexed",
                    url: link.url,
                    kind: "backlink",
                    val: 3,
                    color: palette.link,
                    fx: Math.cos(angle) * radius * xScale,
                    fy: Math.sin(angle) * radius * yScale,
                });
            }
            links.push({ source: link.fromPageId, target: link.toPageId });
        });

        const numFwd = data.forwardlinks.length;
        data.forwardlinks.forEach((link, i) => {
            let angle = 0;
            if (numFwd > 1) {
                angle = 0 - spanRad / 2 + (spanRad * i) / (numFwd - 1);
            }
            const radius = 150 + (i % 5) * 40;

            if (!nodes.has(link.toPageId)) {
                nodes.set(link.toPageId, {
                    id: link.toPageId,
                    name: link.title || "Not Indexed",
                    url: link.url,
                    kind: "forward",
                    val: 3,
                    color: palette.violet,
                    fx: Math.cos(angle) * radius * xScale,
                    fy: Math.sin(angle) * radius * yScale,
                });
            }
            links.push({ source: link.fromPageId, target: link.toPageId });
        });

        return { nodes: Array.from(nodes.values()), links };
    }, [data, pageId, pageTitle, pageUrl, palette, dimensions.width]);

    const backCount = data?.backlinks.length ?? 0;
    const forwardCount = data?.forwardlinks.length ?? 0;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <button className={styles.backBtn} onClick={onBack}>
                    &larr; RETURN
                </button>

                <div className={styles.titleWrap}>
                    <span className={styles.traceLabel}>TRACE / GZ-60K</span>
                    <h2 className={styles.title}>
                        {pageTitle || `Page #${pageId}`}
                    </h2>
                </div>

                <div className={styles.readout} aria-hidden="true">
                    <span>{backCount} BACK</span>
                    <span>{forwardCount} FWD</span>
                </div>
            </header>

            <main className={styles.screen}>
                <div className={styles.grid} aria-hidden="true" />

                {loading && (
                    <div className={styles.msg}>READING TRACE...</div>
                )}
                {error && (
                    <div className={styles.msg}>TRACE ERROR / {error}</div>
                )}

                {!loading && !error && data && (
                    <div ref={graphContainerRef} className={styles.graphWrap}>
                        {dimensions.width > 0 && dimensions.height > 0 && (
                            <ForceGraph2D
                                width={dimensions.width}
                                height={dimensions.height}
                                graphData={graphData}
                                nodeLabel={(node: any) => `
                                    <div style="background: #191a1d; color: #e9eae3; border: 1px solid #3a3b40; padding: 5px 8px; border-radius: 2px; font-family: 'DM Mono', monospace; font-size: 11px; max-width: 320px; line-height: 1.5;">
                                        <strong style="font-weight: 500;">${escapeHtml(node.name)}</strong><br/>
                                        <span style="color: #a9aaa2;">${escapeHtml(node.url)}</span>
                                    </div>
                                `}
                                nodeColor="color"
                                nodeRelSize={4}
                                onNodeClick={(node: any) => {
                                    if (node.url && node.url !== "Current Page") {
                                        window.open(node.url, "_blank");
                                    }
                                }}
                                nodeCanvasObject={(
                                    node: any,
                                    ctx: any,
                                    globalScale: number,
                                ) => {
                                    const label = node.name;
                                    const fontSize =
                                        (dimensions.width > 0 &&
                                        dimensions.width < 700
                                            ? 10
                                            : 11) / globalScale;

                                    if (node.kind === "current") {
                                        ctx.beginPath();
                                        ctx.arc(
                                            node.x,
                                            node.y,
                                            node.val + 4,
                                            0,
                                            2 * Math.PI,
                                            false,
                                        );
                                        ctx.strokeStyle =
                                            "rgba(233, 234, 227, 0.55)";
                                        ctx.lineWidth = 1 / globalScale;
                                        ctx.stroke();
                                    }

                                    ctx.beginPath();
                                    ctx.arc(
                                        node.x,
                                        node.y,
                                        node.val,
                                        0,
                                        2 * Math.PI,
                                        false,
                                    );
                                    ctx.fillStyle = node.color;
                                    ctx.fill();

                                    if (globalScale >= 1.5) {
                                        ctx.font = `${fontSize}px "DM Mono", monospace`;
                                        ctx.textAlign = "center";
                                        ctx.textBaseline = "middle";
                                        ctx.fillStyle = palette.cream;
                                        ctx.fillText(
                                            label,
                                            node.x,
                                            node.y +
                                                node.val +
                                                fontSize * 1.4,
                                        );
                                    }
                                }}
                                linkColor={() =>
                                    "rgba(233, 234, 227, 0.18)"
                                }
                                linkDirectionalArrowLength={3.5}
                                linkDirectionalArrowColor={() =>
                                    "rgba(233, 234, 227, 0.3)"
                                }
                                backgroundColor="transparent"
                                cooldownTicks={80}
                            />
                        )}
                    </div>
                )}

                <div className={styles.legend} aria-label="Graph legend">
                    <span className={styles.legendItem}>
                        <i
                            className={`${styles.dot} ${styles.dotCurrent}`}
                        />
                        THIS PAGE
                    </span>
                    <span className={styles.legendItem}>
                        <i className={`${styles.dot} ${styles.dotBack}`} />
                        BACKLINKS
                    </span>
                    <span className={styles.legendItem}>
                        <i className={`${styles.dot} ${styles.dotForward}`} />
                        FORWARD
                    </span>
                </div>

                <div className={styles.counter} aria-hidden="true">
                    <span>
                        NODES {String(graphData.nodes.length).padStart(2, "0")}
                    </span>
                    <span>
                        EDGES {String(graphData.links.length).padStart(2, "0")}
                    </span>
                    <span className={styles.hint}>
                        SCROLL TO ZOOM / DRAG TO PAN
                    </span>
                </div>
            </main>
        </div>
    );
}
