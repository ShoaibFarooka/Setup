import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import styles from '@/styles/listPage.module.css';
import { ALL_ROLES, ROLE_LABELS, ROLES, canManage } from '@/constants/appConstants';
import useUsers from '@/hooks/useUsers';
import useMe from '@/hooks/useMe';
import useUserStatus from '@/hooks/useUserStatus';
import useDeleteUser from '@/hooks/useDeleteUser';
import useListParams from '@/hooks/useListParams';
import useSearchBox from '@/hooks/useSearchBox';
import PageHeader from '@/components/layout/PageHeader/PageHeader';
import RowActions from '@/components/RowActions/RowActions';
import { Alert, Avatar, Badge, Button, Card, FilterPanel, Input, Modal, PaginationHandler, Select, Skeleton, Table, confirm } from '@/components/ui';
import { confirmDelete } from '@/utils/confirmDelete';
import UserForm from './components/UserForm/UserForm';

const PAGE_SIZE = 20;

const SORT_OPTIONS = [
    { value: '-createdAt', label: 'Newest first' },
    { value: 'createdAt', label: 'Oldest first' },
    { value: 'name', label: 'Name A–Z' },
    { value: '-name', label: 'Name Z–A' },
];
const ROLE_OPTIONS = ALL_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] ?? role }));
const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];

const formatDate = (value) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));

// Example list page (admins): the pagination contract end to end, and managing the records in it. Page, search, sort
// and the role / status filters live in the URL (useListParams), the search box sends once typing stops and follows
// Back and links (useSearchBox), every combination is cached separately (useUsers), and the current page stays visible
// while the next one loads. Each row offers what the admin may do to that account (canManage): edit, activate /
// deactivate, delete (or deactivate when it is in use: confirmDelete). Everyone may edit their own details, but not
// change their own role, deactivate or delete themselves.
const Users = () => {
    const { page, search, sort, filters, setPage, setSearch, setSort, setFilter } = useListParams({ defaultSort: '-createdAt', filters: ['role', 'status'] });
    const [searchText, setSearchText] = useSearchBox(search, setSearch);
    // undefined: closed; null: a new user; a user: editing them
    const [editing, setEditing] = useState(undefined);
    const { data: me } = useMe();
    const userStatus = useUserStatus();
    const deleteUser = useDeleteUser();

    const users = useUsers({ page, limit: PAGE_SIZE, sort, search, ...filters });
    const { items = [], pagination } = users.data ?? {};
    const isSelf = (user) => user.username === me?.username;
    const manages = (user) => canManage(me?.role, user.role);

    const deactivate = (user) => confirm({
        title: `Deactivate ${user.name}?`,
        content: 'The account is logged out everywhere and cannot log in until it is activated again.',
        confirmText: 'Deactivate',
        danger: true,
        onConfirm: () => userStatus.mutateAsync({ id: user.id, active: false }).catch(() => {}),
    });

    const actionsFor = (user) => [
        ...(isSelf(user) || manages(user) ? [{ key: 'edit', label: 'Edit', onClick: () => setEditing(user) }] : []),
        ...(isSelf(user) || !manages(user) ? [] : [
            user.active
                ? { key: 'deactivate', label: 'Deactivate', onClick: () => deactivate(user) }
                : { key: 'activate', label: 'Activate', onClick: () => userStatus.mutate({ id: user.id, active: true }) },
            {
                key: 'delete',
                label: 'Delete',
                danger: true,
                onClick: () => confirmDelete({
                    title: `Delete ${user.name}?`,
                    inUseTitle: `${user.name} cannot be deleted`,
                    onDelete: () => deleteUser.mutateAsync(user.id),
                    onDeactivate: user.active ? () => userStatus.mutateAsync({ id: user.id, active: false }) : null,
                }),
            },
        ]),
    ];

    // responsive: the screen widths a column shows at (Ant Design breakpoints: sm >= 576px, md >= 768px, lg >= 992px),
    // so the name, status and actions stay in view on phones without scrolling sideways
    const columns = [
        {
            key: 'name',
            title: 'Name',
            dataIndex: 'name',
            render: (name, user) => (
                <span className={styles.nameCell}>
                    <Avatar name={name} size="sm" />
                    {name}
                    {isSelf(user) && <Badge tone="info">You</Badge>}
                </span>
            ),
        },
        { key: 'username', title: 'Username', dataIndex: 'username', responsive: ['lg'] },
        { key: 'email', title: 'Email', dataIndex: 'email', responsive: ['md'] },
        {
            key: 'role',
            title: 'Role',
            dataIndex: 'role',
            render: (role) => <Badge tone={role === ROLES.admin ? 'primary' : 'neutral'}>{ROLE_LABELS[role] || role}</Badge>,
            responsive: ['sm'],
        },
        {
            key: 'status',
            title: 'Status',
            dataIndex: 'active',
            render: (active) => <Badge tone={active ? 'success' : 'warning'}>{active ? 'Active' : 'Inactive'}</Badge>,
        },
        // data-varies: the dates change between E2E runs, so the screenshots mask them (e2e/visual.spec.js)
        { key: 'createdAt', title: 'Joined', dataIndex: 'createdAt', render: formatDate, onCell: () => ({ 'data-varies': '' }), responsive: ['sm'] },
        {
            key: 'actions',
            title: <span className={styles.visuallyHidden}>Actions</span>,
            align: 'end',
            width: 56,
            render: (_, user) => {
                const actions = actionsFor(user);
                return actions.length > 0 && <RowActions label={`Actions for ${user.name}`} items={actions} />;
            },
        },
    ];

    const filtered = filters.role || filters.status;
    const emptyText = search ? `No users match "${search}"` : (filtered ? 'No users match these filters' : 'No users yet');

    return (
        <div className={styles.page}>
            <PageHeader
                title="Users"
                subtitle="Everyone who can log in"
                actions={<Button icon={<FiPlus aria-hidden="true" />} onClick={() => setEditing(null)}>New user</Button>}
            />

            <div className={styles.toolbar}>
                <Input
                    type="search"
                    aria-label="Search users"
                    placeholder="Search by name, username or email"
                    className={styles.search}
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                />
                <FilterPanel label="Filters" count={[filters.role, filters.status].filter(Boolean).length}>
                    <Select aria-label="Role" className={styles.select} placeholder="All roles" options={ROLE_OPTIONS} value={filters.role} onChange={(event) => setFilter('role', event.target.value)} />
                    <Select aria-label="Status" className={styles.select} placeholder="All statuses" options={STATUS_OPTIONS} value={filters.status} onChange={(event) => setFilter('status', event.target.value)} />
                    <Select aria-label="Sort users" className={styles.select} options={SORT_OPTIONS} value={sort} onChange={(event) => setSort(event.target.value)} />
                </FilterPanel>
            </div>

            {users.isError && (
                <Alert tone="danger" title="The users could not be loaded" action={<Button size="sm" variant="secondary" onClick={() => users.refetch()}>Try again</Button>}>
                    {users.error.message}
                </Alert>
            )}

            <Card padding="none">
                {users.isPending ? (
                    <div className={styles.loading} aria-busy="true">
                        <Skeleton height="1.25rem" lines={6} />
                    </div>
                ) : (
                    <>
                        <Table label="Users" columns={columns} data={items} loading={users.isPlaceholderData} emptyText={emptyText} />
                        {pagination?.totalItems > 0 && (
                            <div className={styles.footer}>
                                <PaginationHandler
                                    count={items.length}
                                    totalCount={pagination.totalItems}
                                    pageIndex={pagination.page}
                                    totalPages={pagination.totalPages}
                                    handlePageChange={setPage}
                                />
                            </div>
                        )}
                    </>
                )}
            </Card>

            <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit user' : 'New user'} width={640}>
                {editing !== undefined && <UserForm user={editing ?? undefined} actorRole={me?.role} isSelf={Boolean(editing && isSelf(editing))} onDone={() => setEditing(undefined)} />}
            </Modal>
        </div>
    );
};

export default Users;
