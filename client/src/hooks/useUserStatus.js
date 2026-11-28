import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/services/userService';
import { queryKeys } from './queryKeys';
import { toast } from '@/components/ui';

// Admins: userStatus.mutate({ id, active }) activates or deactivates an account (deactivating logs it out everywhere)
const useUserStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, active }) => userService.setStatus(id, active),
        onSuccess: (user) => {
            queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
            toast.success(user.active ? 'User activated' : 'User deactivated');
        },
    });
};

export default useUserStatus;
