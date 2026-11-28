import { api } from '@/lib/axiosInstance';
import { withoutEmpty } from '@/utils/listUtils';

// Server routes /api/users/* (server/src/routes/user.routes.js)
export const userService = {
    // The logged-in user -> { name, username, email, role }
    getMe: () => api.get('/api/users/me').then((data) => data.user),
    // Changes your own name and / or email -> the updated user (same shape as getMe)
    updateMe: (changes) => api.patch('/api/users/me', changes).then((data) => data.user),
    // Admins: one page of users -> { items, pagination: { page, limit, totalItems, totalPages } }
    // params: { page, limit, sort, search } (the pagination contract in ../CLAUDE.md); empty values are left out
    list: (params) => api.get('/api/users', { params: withoutEmpty(params) }),
    // Admins: accounts -> the account as the list shows it ({ id, name, username, email, role, active, createdAt })
    create: (values) => api.post('/api/users', values).then((data) => data.user),
    update: (id, changes) => api.patch(`/api/users/${id}`, changes).then((data) => data.user),
    setStatus: (id, active) => api.patch(`/api/users/${id}/status`, { active }).then((data) => data.user),
    // A 409 means other records use the account: its data.usage says which (confirmDelete offers to deactivate)
    remove: (id) => api.delete(`/api/users/${id}`),
};
