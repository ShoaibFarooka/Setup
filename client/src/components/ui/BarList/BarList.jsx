import styles from './BarList.module.css';

// A ranked list with a bar for each (the longest is the largest): readable as text, the bars only help the eye.
// items: [{ key, label, value, detail? }], largest first; label: the list's name for screen readers.
// formatNumber: the digits of the app's language.
const BarList = ({ items, label, formatNumber = String }) => {
    const largest = Math.max(...items.map((item) => item.value), 1);

    return (
        <ol className={styles.list} aria-label={label}>
            {items.map((item) => (
                <li key={item.key} className={styles.item}>
                    <div className={styles.text}>
                        <span className={styles.label} dir="auto">{item.label}</span>
                        <span className={styles.value}>
                            {formatNumber(item.value)}
                            {item.detail && <span className={styles.detail}> · {item.detail}</span>}
                        </span>
                    </div>
                    <div className={styles.track} aria-hidden="true">
                        <div className={styles.bar} style={{ inlineSize: `${Math.max(2, (item.value / largest) * 100)}%` }} />
                    </div>
                </li>
            ))}
        </ol>
    );
};

export default BarList;
