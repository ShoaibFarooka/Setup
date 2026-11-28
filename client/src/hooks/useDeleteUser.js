import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/services/userService';
import { queryKeys } from './queryKeys';
import { toast } from '@/components/ui';
import { t } from '@/lib/i18n';

// Admins: deleteUser.mutateAsync(id). Errors are left to the caller (silentError): an account in use (409) is offered
// for deactivation instead of only showing a message (utils/confirmDelete.js).
const useDeleteUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: userService.remove,
        meta: { silentError: true },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
            toast.success(t('users.deleted'));
        },
    });
};

export default useDeleteUser;
