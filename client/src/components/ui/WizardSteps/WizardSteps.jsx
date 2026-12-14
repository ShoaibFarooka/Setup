import clsx from 'clsx';
import styles from './WizardSteps.module.css';
import Button from '../Button/Button';
import { useUiTexts } from '../UiProvider/uiTexts';

// The steps of a multi-step form, in order: done ones can be opened again, later ones only through the form's "Next"
// (which checks the current step first). steps: [label]; current: index; onOpen(index); label: the list's name for
// screen readers ("Steps"). The current step has aria-current="step"; on phones the labels are hidden from sight only
// (screen readers still read each step's name). Its digits come from UiProvider texts (formatNumber).
const WizardSteps = ({ steps, current, onOpen, label }) => {
    const { formatNumber } = useUiTexts();

    return (
        <nav aria-label={label}>
            <ol className={styles.steps}>
                {steps.map((step, index) => {
                    const state = index < current ? 'done' : (index === current ? 'current' : 'next');
                    const number = <span className={styles.number} aria-hidden="true">{formatNumber(index + 1)}</span>;
                    return (
                        <li key={step} className={clsx(styles.step, styles[state])} aria-current={state === 'current' ? 'step' : undefined}>
                            {state === 'done' ? (
                            // Its name is the step's: on phones the label is hidden from sight only
                                <Button variant="ghost" size="sm" className={styles.doneButton} icon={number} onClick={() => onOpen(index)}>
                                    <span className={styles.label}>{step}</span>
                                </Button>
                            ) : (
                                <span className={styles.static}>
                                    {number}
                                    <span className={styles.label}>{step}</span>
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default WizardSteps;
