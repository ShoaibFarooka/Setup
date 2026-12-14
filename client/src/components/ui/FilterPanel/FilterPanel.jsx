import { useId, useState } from 'react';
import clsx from 'clsx';
import { FiSliders } from 'react-icons/fi';
import styles from './FilterPanel.module.css';
import Button from '../Button/Button';
import Badge from '../Badge/Badge';

// A list's filters and sort, inside its toolbar. On wider screens they stay in the toolbar as they are; on phones
// (480px and narrower) they fold away behind a button that says how many are set, so the list starts on the first
// screen instead of after a screen of fields. label: the button's text ("Filters"); count: how many filters are
// set (shown on the button when more than 0).
const FilterPanel = ({ label, count = 0, className, children }) => {
    const [open, setOpen] = useState(false);
    const id = useId();

    return (
        <>
            <span className={styles.toggle}>
                <Button variant="secondary" icon={<FiSliders aria-hidden="true" />} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
                    {label}
                    {/* The space: screen readers say "Filters 2", not "Filters2" */}
                    {count > 0 && <>{' '}<Badge tone="primary">{count}</Badge></>}
                </Button>
            </span>
            <div id={id} className={clsx(styles.panel, open && styles.open, className)}>
                {children}
            </div>
        </>
    );
};

export default FilterPanel;
