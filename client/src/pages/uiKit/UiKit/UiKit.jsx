import { useState } from 'react';
import { FiCheckCircle, FiInbox, FiMoreVertical } from 'react-icons/fi';
import styles from './UiKit.module.css';
import PageHeader from '@/components/layout/PageHeader/PageHeader';
import {
    Alert, Avatar, Badge, Button, Card, Checkbox, DescriptionList, DropdownMenu, EmptyState, FormField, IconButton,
    ImageInput, Input, PaginationHandler, PasswordInput, RadioGroup, SearchSelect, Select, Skeleton, Switch, Table, Tabs, Textarea,
} from '@/components/ui';

// Every ui component in each tone and state, on one page. It exists only in the E2E build (VITE_UI_KIT, see
// playwright.config.js): e2e/a11y.spec.js runs axe on it in both themes (colours no app page uses yet are
// checked too), e2e/visual.spec.js screenshots it, and e2e/ui-kit.spec.js tests the controls that need a real
// browser (SearchSelect with choose()). A new ui component or tone goes on this page.
const TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const COUNTRIES = [
    { value: 'PK', label: 'Pakistan' },
    { value: 'PT', label: 'Portugal' },
    { value: 'SA', label: 'Saudi Arabia' },
    { value: 'SE', label: 'Sweden' },
];
const ROWS = [
    { id: 1, name: 'Ada Lovelace', role: 'Admin' },
    { id: 2, name: 'Grace Hopper', role: 'User' },
];

const UiKit = () => {
    const [country, setCountry] = useState('');
    const [countries, setCountries] = useState(['SA']);
    const [plan, setPlan] = useState('monthly');
    const [notify, setNotify] = useState(true);
    const [avatar, setAvatar] = useState(undefined);

    return (
        <main className={styles.page}>
            <PageHeader title="UI kit" subtitle="Every ui component, in each tone and state" />

            <Card title="Buttons">
                <div className={styles.row}>
                    {['primary', 'secondary', 'ghost', 'danger', 'dangerOutline'].map((variant) => (
                        <Button key={variant} variant={variant}>{variant}</Button>
                    ))}
                    <Button disabled>Disabled</Button>
                    <Button loading>Loading</Button>
                    <Button size="sm">Small</Button>
                    <Button size="lg">Large</Button>
                    <IconButton label="More actions" icon={<FiMoreVertical />} />
                    <DropdownMenu items={[{ key: 'edit', label: 'Edit', onClick: () => {} }, { key: 'delete', label: 'Delete', danger: true, onClick: () => {} }]}>
                        <Button variant="secondary">Menu</Button>
                    </DropdownMenu>
                </div>
            </Card>

            <Card title="Badges">
                <div className={styles.row}>
                    {TONES.map((tone) => <Badge key={tone} tone={tone}>{tone}</Badge>)}
                </div>
            </Card>

            <Card title="Alerts">
                <div className={styles.stack}>
                    {['info', 'success', 'warning', 'danger'].map((tone) => (
                        <Alert key={tone} tone={tone} title={`A ${tone} message`}>Some details about it.</Alert>
                    ))}
                </div>
            </Card>

            <Card title="Empty states">
                <div className={styles.grid}>
                    {['neutral', 'success', 'warning', 'danger'].map((tone) => (
                        <EmptyState key={tone} tone={tone} titleAs="h3" icon={tone === 'success' ? <FiCheckCircle /> : <FiInbox />} title={`${tone} state`} description="What happened, and what to do next." />
                    ))}
                </div>
            </Card>

            <Card title="Form controls">
                <div className={styles.grid}>
                    <FormField label="Name" hint="As on your passport"><Input placeholder="Ada Lovelace" /></FormField>
                    <FormField label="Email" error="Enter a valid email address"><Input defaultValue="not-an-email" /></FormField>
                    <FormField label="Password"><PasswordInput placeholder="Your password" /></FormField>
                    <FormField label="Disabled"><Input disabled defaultValue="Cannot change" /></FormField>
                    <FormField label="Role"><Select placeholder="Choose a role" options={[{ value: 'admin', label: 'Admin' }, { value: 'user', label: 'User' }]} /></FormField>
                    <FormField label="Country"><SearchSelect placeholder="Type to find a country" options={COUNTRIES} value={country} onChange={setCountry} /></FormField>
                    <FormField label="Countries"><SearchSelect multiple placeholder="Type to add countries" options={COUNTRIES} value={countries} onChange={setCountries} /></FormField>
                    <FormField label="Notes"><Textarea rows={3} placeholder="Anything else" /></FormField>
                    <FormField label="Avatar" hint="PNG or JPEG, up to 2 MB"><ImageInput accept="image/png,image/jpeg" value={avatar} onChange={setAvatar} /></FormField>
                </div>
                <div className={styles.row}>
                    <Checkbox label="Remember me" defaultChecked />
                    <Checkbox label="Not available" disabled />
                    <Switch label="Email notifications" checked={notify} onChange={setNotify} />
                </div>
                <RadioGroup label="Plan" name="plan" direction="horizontal" value={plan} onChange={setPlan} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }, { value: 'lifetime', label: 'Lifetime', disabled: true }]} />
            </Card>

            <Card title="Content">
                <div className={styles.grid}>
                    <DescriptionList items={[{ key: 'name', label: 'Name', value: 'Ada Lovelace' }, { key: 'phone', label: 'Phone', value: '' }]} />
                    <div className={styles.row}>
                        <Avatar name="Ada Lovelace" size="sm" />
                        <Avatar name="Ada Lovelace" />
                        <Avatar name="Ada Lovelace" size="lg" />
                    </div>
                    <Skeleton lines={3} />
                </div>
                <Tabs items={[{ key: 'one', label: 'First tab', children: 'The first view' }, { key: 'two', label: 'Second tab', children: 'The second view' }]} />
                <Table label="People" columns={[{ key: 'name', title: 'Name', dataIndex: 'name' }, { key: 'role', title: 'Role', dataIndex: 'role' }]} data={ROWS} />
                <PaginationHandler count={20} totalCount={45} pageIndex={2} totalPages={3} handlePageChange={() => {}} />
            </Card>
        </main>
    );
};

export default UiKit;
