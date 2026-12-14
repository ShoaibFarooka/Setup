import { useState } from 'react';
import clsx from 'clsx';
import styles from './DailyChart.module.css';
import Button from '../Button/Button';
import useElementWidth from '@/hooks/useElementWidth';
import { niceMax } from './niceMax';

// Figures per day as bars, one series at a time (a toggle when there are several), in the brand colour. Hover or the
// arrow keys (the chart takes focus) show a day's figures; a hidden table carries the same for screen readers. No chart
// library: plain SVG, drawn at the width it has so its text stays 12px on phones too.
//   days: [{ day: 'YYYY-MM-DD', orders: 3, revenue: 120 }], oldest first
//   metrics: [{ key: 'orders', label: 'Orders' }, ...]; label: the chart's name ("Last 30 days")
//   texts: { show: 'Show per day', today: 'Today', day: 'Day', table: 'Figures per day' }
//   formatNumber / formatDate(dateString, options): the app's language (the browser's by default)
const DEFAULT_TEXTS = { show: 'Show per day', today: 'Today', day: 'Day', table: 'Figures per day' };
const DEFAULT_WIDTH = 720;
const HEIGHT = 220;
const PLOT = { top: 12, right: 8, bottom: 28, left: 36 };
const RADIUS = 4;
const defaultFormatDate = (value, options) => new Intl.DateTimeFormat(undefined, options).format(new Date(value));

// A bar with rounded top corners, standing on the baseline
const barPath = (x, y, width, height) => {
    const r = Math.min(RADIUS, width / 2, height);
    return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
};

const DailyChart = ({ days, metrics, label, texts, formatNumber = String, formatDate = defaultFormatDate }) => {
    const words = { ...DEFAULT_TEXTS, ...texts };
    const [metric, setMetric] = useState(metrics[0].key);
    const [active, setActive] = useState(null);
    const [frameRef, measured] = useElementWidth(DEFAULT_WIDTH);
    const width = Math.max(280, measured);
    // Fewer date labels when narrow, so they never overlap
    const labelEvery = width < 480 ? 14 : 7;

    const values = days.map((day) => day[metric] ?? 0);
    const top = niceMax(Math.max(...values, 0));
    const plotWidth = width - PLOT.left - PLOT.right;
    const plotHeight = HEIGHT - PLOT.top - PLOT.bottom;
    const slot = plotWidth / days.length;
    const barWidth = Math.min(16, slot * 0.6);
    const yOf = (value) => PLOT.top + plotHeight - (value / top) * plotHeight;
    // Noon, so the day is the same in every time zone
    const dayLabel = (day, options) => formatDate(`${day}T12:00:00`, options);
    const current = metrics.find((item) => item.key === metric);

    // The slot under the pointer, from its position across the drawn width (the chart scales with its box)
    const pointAt = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * width - PLOT.left;
        setActive(Math.min(days.length - 1, Math.max(0, Math.floor(x / slot))));
    };

    const onKeyDown = (event) => {
        const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -days.length, End: days.length };
        if (moves[event.key] !== undefined) {
            event.preventDefault();
            setActive((now) => Math.min(days.length - 1, Math.max(0, (now ?? days.length - 1) + moves[event.key])));
        }
    };

    const tooltip = active !== null && days[active];

    return (
        <div className={styles.chart}>
            {metrics.length > 1 && (
                <div className={styles.toolbar} role="group" aria-label={words.show}>
                    {metrics.map((item) => (
                        <Button key={item.key} size="sm" variant={metric === item.key ? 'secondary' : 'ghost'} aria-pressed={metric === item.key} onClick={() => setMetric(item.key)}>
                            {item.label}
                        </Button>
                    ))}
                </div>
            )}

            {/* Time runs left to right in every language, as on a calendar */}
            <div className={styles.frame} dir="ltr" ref={frameRef}>
                <svg
                    viewBox={`0 0 ${width} ${HEIGHT}`}
                    className={styles.svg}
                    role="img"
                    aria-label={`${label}: ${current.label}`}
                    tabIndex={0}
                    onPointerMove={pointAt}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive((now) => now ?? days.length - 1)}
                    onBlur={() => setActive(null)}
                    onKeyDown={onKeyDown}
                >
                    {[0, 1, 2, 3, 4].map((step) => {
                        const value = (top / 4) * step;
                        const y = yOf(value);
                        return (
                            <g key={step}>
                                <line x1={PLOT.left} x2={width - PLOT.right} y1={y} y2={y} className={step === 0 ? styles.baseline : styles.grid} />
                                <text x={PLOT.left - 8} y={y} className={styles.axis} textAnchor="end" dominantBaseline="middle">{formatNumber(value)}</text>
                            </g>
                        );
                    })}
                    {days.map((day, index) => {
                        const x = PLOT.left + slot * index + (slot - barWidth) / 2;
                        const value = day[metric] ?? 0;
                        const y = yOf(value);
                        return (
                            <g key={day.day}>
                                {index === active && <rect x={PLOT.left + slot * index} y={PLOT.top} width={slot} height={plotHeight} className={styles.highlight} />}
                                {value > 0 && <path d={barPath(x, y, barWidth, PLOT.top + plotHeight - y)} className={clsx(styles.bar, active !== null && index !== active && styles.dim)} />}
                                {(index % labelEvery === (days.length - 1) % labelEvery) && (
                                    <text x={x + barWidth / 2} y={HEIGHT - 8} className={styles.axis} textAnchor="middle">
                                        {index === days.length - 1 ? words.today : dayLabel(day.day, { day: 'numeric', month: 'short' })}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>
                {tooltip && (
                    <div
                        className={styles.tooltip}
                        style={{ insetInlineStart: `${Math.min(88, Math.max(12, ((PLOT.left + slot * (active + 0.5)) / width) * 100))}%` }}
                        aria-live="polite"
                    >
                        <strong>{dayLabel(tooltip.day, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
                        {metrics.map((item) => <span key={item.key}>{item.label}: {formatNumber(tooltip[item.key] ?? 0)}</span>)}
                    </div>
                )}
            </div>

            {/* Hidden on a box around the table: a table ignores a 1px width and stays as wide as its content, which made
                the whole page wider than a phone screen */}
            <div className={styles.hidden}>
                <table>
                    <caption>{words.table}</caption>
                    <thead>
                        <tr>
                            <th scope="col">{words.day}</th>
                            {metrics.map((item) => <th key={item.key} scope="col">{item.label}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((day) => (
                            <tr key={day.day}>
                                <th scope="row">{dayLabel(day.day, { dateStyle: 'medium' })}</th>
                                {metrics.map((item) => <td key={item.key}>{formatNumber(day[item.key] ?? 0)}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DailyChart;
