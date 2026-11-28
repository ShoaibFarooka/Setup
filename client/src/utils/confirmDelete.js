import { confirm, toast } from '@/components/ui';
import { t } from '@/lib/i18n';
import { getErrorMessage } from './errorUtils';

// Asks before deleting a record. The server refuses to delete one that other records still use (409, its message says
// so): then, if the record is active, a second dialog offers to deactivate it instead (README "Records admins manage").
//   title: 'Delete Grace Hopper?'; inUseTitle: 'Grace Hopper cannot be deleted'
//   onDelete / onDeactivate: return promises (the mutations' mutateAsync); onDeactivate: null when already inactive
export const confirmDelete = ({ title, inUseTitle, onDelete, onDeactivate }) => confirm({
    title,
    content: t('records.deleteText'),
    confirmText: t('records.delete'),
    danger: true,
    // Resolves either way, so this dialog closes; a refusal continues in a toast or the second dialog
    onConfirm: () => onDelete().catch((error) => {
        if (error.status === 409 && onDeactivate) {
            confirm({
                title: inUseTitle,
                content: t('records.inUseText', { message: error.message }),
                confirmText: t('records.deactivate'),
                // The mutation shows its own error message
                onConfirm: () => onDeactivate().catch(() => {}),
            });
            return;
        }
        toast.error(getErrorMessage(error));
    }),
});
