import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { FiArrowDownRight, FiArrowUpRight, FiMinus } from 'react-icons/fi';
import styles from './StatTile.module.css';

const DEFAULT_TEXTS = {
    up: (percent) => `Up ${percent}% from last month`,
    down: (percent) => `Down ${percent}% from last month`,
    same: 'Same as last month',
    newOnes: 'New this month',
    none: 'None yet',
};

// The line under the figure for a change { current, previous }: an arrow and words, never colour alone
const changeLine = ({ current, previous }, texts, formatNumber) => {
    if (previous === 0) {
        return current === 0 ? texts.none : texts.newOnes;
    }
    const percent = Math.round(((current - previous) / previous) * 100);
    const Arrow = percent > 0 ? FiArrowUpRight : (percent < 0 ? FiArrowDownRight : FiMinus);
    const words = percent === 0 ? texts.same : texts[percent > 0 ? 'up' : 'down'](formatNumber(Math.abs(percent)));
    return (
        <>
            <Arrow aria-hidden="true" className={styles.arrow} />
            {words}
        </>
    );
};

// One headline figure: its name, the number (already formatted), and a line under it. change: { current, previous }
// compares this period with the last one; hint: a plain line instead. to: a page of this app it opens.
// texts / formatNumber: the words and digits of the app's language (English by default).
const StatTile = ({ label, value, change, hint, to, icon, texts, formatNumber = String }) => {
    const line = change ? changeLine(change, { ...DEFAULT_TEXTS, ...texts }, formatNumber) : hint;

    const content = (
        <>
            <span className={styles.label}>
                {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
                {label}
            </span>
            {/* Spaces between the parts, so screen readers read "Users 28 Up 12% from last month" (the layout ignores them) */}
            {' '}
            <span className={styles.value}>{value}</span>
            {line && <>{' '}<span className={styles.line}>{line}</span></>}
        </>
    );

    return to
        ? <Link to={to} className={clsx(styles.tile, styles.link)}>{content}</Link>
        : <div className={styles.tile}>{content}</div>;
};

export default StatTile;
