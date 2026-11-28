import styles from './ServerErrors.module.css';
import { Alert } from '@/components/ui';

// A refused submission in one place: the server's message and each field's message (an ApiError's errors). For a
// form whose fields are not all on screen (a multi-step form's last step), where a field's own error would be unseen.
// error: an ApiError, or null for nothing.
const ServerErrors = ({ error }) => {
    if (!error) {
        return null;
    }
    const messages = [...new Set(Object.values(error.errors ?? {}).filter((message) => typeof message === 'string'))];
    return (
        <Alert tone="danger" title={error.message}>
            {messages.length > 0 && (
                <ul className={styles.list}>
                    {messages.map((message) => <li key={message}>{message}</li>)}
                </ul>
            )}
        </Alert>
    );
};

export default ServerErrors;
