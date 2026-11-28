import { useState } from 'react';
import styles from '@/styles/recordForm.module.css';
import useSaveUser from '@/hooks/useSaveUser';
import { MANAGES, ROLE_LABELS, ROLES } from '@/constants/appConstants';
import { Button, FormField, Input, PasswordInput, Select } from '@/components/ui';
import { userSchema } from '@/validations/userValidations';
import { validateForm } from '@/utils/validationUtils';

// Creates an account (user: undefined) or changes one. actorRole: the logged-in role, which decides the roles that can
// be given (MANAGES). isSelf: your own account, whose role stays as it is (the server refuses it too). onDone closes
// the dialog.
const UserForm = ({ user, actorRole, isSelf = false, onDone }) => {
    const editing = Boolean(user);
    const [values, setValues] = useState({
        name: user?.name ?? '',
        username: user?.username ?? '',
        email: user?.email ?? '',
        password: '',
        role: user?.role ?? ROLES.user,
    });
    const [errors, setErrors] = useState({});
    const saveUser = useSaveUser();

    const handleChange = (event) => {
        const { name, value } = event.target;
        setValues({ ...values, [name]: value });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const newErrors = await validateForm(userSchema(editing), values);
        setErrors(newErrors);
        if (Object.keys(newErrors).length > 0) {
            return;
        }
        // An empty password while editing means "keep it"; your own role is never sent
        const { password, role, ...rest } = values;
        const sent = { ...rest, ...(password ? { password } : {}), ...(isSelf ? {} : { role }) };
        // A server error (e.g. the email belongs to another account) shows a message and keeps the form open
        saveUser.mutate({ id: user?.id, values: sent }, { onSuccess: onDone });
    };

    const field = (name) => ({ name, value: values[name], onChange: handleChange });
    const roles = isSelf ? [user.role] : (MANAGES[actorRole] ?? []);

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.grid}>
                <FormField label="Name" error={errors.name} required>
                    <Input autoComplete="off" {...field('name')} />
                </FormField>
                <FormField label="Username" error={errors.username} required>
                    <Input autoComplete="off" {...field('username')} />
                </FormField>
                <FormField label="Email" error={errors.email} required>
                    <Input type="email" autoComplete="off" {...field('email')} />
                </FormField>
                <FormField label="Role" hint={isSelf ? 'Your own role cannot be changed' : undefined} error={errors.role} required>
                    <Select disabled={roles.length < 2} options={roles.map((role) => ({ value: role, label: ROLE_LABELS[role] ?? role }))} {...field('role')} />
                </FormField>
            </div>
            <FormField
                label={editing ? 'New password' : 'Password'}
                hint={editing ? 'Leave it empty to keep the password. A new one logs the account out everywhere.' : '8-72 characters with a letter and a number'}
                error={errors.password}
                required={!editing}
            >
                <PasswordInput autoComplete="new-password" {...field('password')} />
            </FormField>
            <div className={styles.actions}>
                <Button variant="ghost" onClick={onDone}>Cancel</Button>
                <Button type="submit" loading={saveUser.isPending}>Save</Button>
            </div>
        </form>
    );
};

export default UserForm;
