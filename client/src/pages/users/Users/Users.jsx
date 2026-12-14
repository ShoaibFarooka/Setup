import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import styles from '@/styles/listPage.module.css';
import { ALL_ROLES, ROLES, canManage } from '@/constants/appConstants';
import useUsers from '@/hooks/useUsers';
import useMe from '@/hooks/useMe';
import useUserStatus from '@/hooks/useUserStatus';
import useDeleteUser from '@/hooks/useDeleteUser';
import useListParams from '@/hooks/useListParams';
import useSearchBox from '@/hooks/useSearchBox';
import useLanguage from '@/hooks/useLanguage';
import PageHeader from '@/components/layout/PageHeader/PageHeader';
import RowActions from '@/components/RowActions/RowActions';
import { Alert, Avatar, Badge, Button, Card, FilterPanel, Input, Modal, PaginationHandler, Select, Skeleton, Table, confirm } from '@/components/ui';
import { confirmDelete } from '@/utils/confirmDelete';
import UserForm from './components/UserForm/UserForm';

const PAGE_SIZE = 20;

// label: a key in src/locales/*.json
const SORT_OPTIONS = [
    { value: '-createdAt', label: 'users.sortNewest' },
    { value: 'createdAt', label: 'users.sortOldest' },
    { value: 'name', label: 'users.sortNameAsc' },
    { value: '-name', label: 'users.sortNameDesc' },
];

// Example list page (admins): the pagination contract end to end, and managing the records in it. Page, search, sort
// and the role / status filters live in the URL (useListParams), the search box sends once typing stops and follows
// Back and links (useSearchBox), every combination is cached separately (useUsers), and the current page stays visible
// while the next one loads. Each row offers what the admin may do to that account (canManage): edit, activate /
// deactivate, delete (or deactivate when it is in use: confirmDelete). Everyone may edit their own details, but not
// change their own role, deactivate or delete themselves.
const Users = () => {
    const { page, search, sort, filters, setPage, setSearch, setSort, setFilter } = useListParams({ defaultSort: '-createdAt', filters: ['role', 'status'] });
    const { t, formatDate } = useLanguage();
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
        title: t('users.deactivateTitle', { name: user.name }),
        content: t('users.deactivateText'),
        confirmText: t('users.deactivate'),
        danger: true,
        onConfirm: () => userStatus.mutateAsync({ id: user.id, active: false }).catch(() => {}),
    });

    const actionsFor = (user) => [
        ...(isSelf(user) || manages(user) ? [{ key: 'edit', label: t('users.edit'), onClick: () => setEditing(user) }] : []),
        ...(isSelf(user) || !manages(user) ? [] : [
            user.active
                ? { key: 'deactivate', label: t('users.deactivate'), onClick: () => deactivate(user) }
                : { key: 'activate', label: t('users.activate'), onClick: () => userStatus.mutate({ id: user.id, active: true }) },
            {
                key: 'delete',
                label: t('users.delete'),
                danger: true,
                onClick: () => confirmDelete({
                    title: t('users.deleteTitle', { name: user.name }),
                    inUseTitle: t('users.inUseTitle', { name: user.name }),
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
            title: t('users.name'),
            dataIndex: 'name',
            render: (name, user) => (
                <span className={styles.nameCell}>
                    <Avatar name={name} size="sm" />
                    {name}
                    {isSelf(user) && <Badge tone="info">{t('users.you')}</Badge>}
                </span>
            ),
        },
        { key: 'username', title: t('users.username'), dataIndex: 'username', render: (value) => <span className={styles.ltr}>{value}</span>, responsive: ['lg'] },
        { key: 'email', title: t('users.email'), dataIndex: 'email', render: (value) => <span className={styles.ltr}>{value}</span>, responsive: ['md'] },
        {
            key: 'role',
            title: t('users.role'),
            dataIndex: 'role',
            render: (role) => <Badge tone={role === ROLES.admin ? 'primary' : 'neutral'}>{t(`roles.${role}`)}</Badge>,
            responsive: ['sm'],
        },
        {
            key: 'status',
            title: t('users.status'),
            dataIndex: 'active',
            render: (active) => <Badge tone={active ? 'success' : 'warning'}>{t(active ? 'users.active' : 'users.inactive')}</Badge>,
        },
        // data-varies: the dates change between E2E runs, so the screenshots mask them (e2e/visual.spec.js)
        { key: 'createdAt', title: t('users.joined'), dataIndex: 'createdAt', render: (value) => formatDate(value), onCell: () => ({ 'data-varies': '' }), responsive: ['sm'] },
        {
            key: 'actions',
            title: <span className={styles.visuallyHidden}>{t('users.actions')}</span>,
            align: 'end',
            width: 56,
            render: (_, user) => {
                const actions = actionsFor(user);
                return actions.length > 0 && <RowActions label={t('users.actionsFor', { name: user.name })} items={actions} />;
            },
        },
    ];

    const filtered = filters.role || filters.status;
    const emptyText = search ? t('users.noMatch', { search }) : (filtered ? t('users.noFilterMatch') : t('users.empty'));

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('users.title')}
                subtitle={t('users.subtitle')}
                actions={<Button icon={<FiPlus aria-hidden="true" />} onClick={() => setEditing(null)}>{t('users.new')}</Button>}
            />

            <div className={styles.toolbar}>
                <Input
                    type="search"
                    aria-label={t('users.search')}
                    placeholder={t('users.searchPlaceholder')}
                    className={styles.search}
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                />
                <FilterPanel label={t('users.filters')} count={[filters.role, filters.status].filter(Boolean).length}>
                    <Select
                        aria-label={t('users.role')}
                        className={styles.select}
                        placeholder={t('users.allRoles')}
                        options={ALL_ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) }))}
                        value={filters.role}
                        onChange={(event) => setFilter('role', event.target.value)}
                    />
                    <Select
                        aria-label={t('users.status')}
                        className={styles.select}
                        placeholder={t('users.allStatuses')}
                        options={[{ value: 'active', label: t('users.active') }, { value: 'inactive', label: t('users.inactive') }]}
                        value={filters.status}
                        onChange={(event) => setFilter('status', event.target.value)}
                    />
                    <Select aria-label={t('users.sort')} className={styles.select} options={SORT_OPTIONS.map((option) => ({ ...option, label: t(option.label) }))} value={sort} onChange={(event) => setSort(event.target.value)} />
                </FilterPanel>
            </div>

            {users.isError && (
                <Alert tone="danger" title={t('users.loadFailed')} action={<Button size="sm" variant="secondary" onClick={() => users.refetch()}>{t('users.tryAgain')}</Button>}>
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
                        <Table label={t('users.table')} columns={columns} data={items} loading={users.isPlaceholderData} emptyText={emptyText} />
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

            <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? t('users.editTitle') : t('users.createTitle')} width={640}>
                {editing !== undefined && <UserForm user={editing ?? undefined} actorRole={me?.role} isSelf={Boolean(editing && isSelf(editing))} onDone={() => setEditing(undefined)} />}
            </Modal>
        </div>
    );
};

export default Users;
