import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/services/userService';
import { queryKeys } from './queryKeys';
import { toast } from '@/components/ui';
import { t } from '@/lib/i18n';

// Admins: saveUser.mutate({ id, values }) creates an account (no id) or changes one. Every users query is refreshed
// afterwards, the logged-in user's own too (an admin may edit themselves). A failure shows the server's message.
const useSaveUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, values }) => (id ? userService.update(id, values) : userService.create(values)),
        onSuccess: (_user, { id }) => {
            queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
            toast.success(t(id ? 'users.updated' : 'users.created'));
        },
    });
};

export default useSaveUser;
