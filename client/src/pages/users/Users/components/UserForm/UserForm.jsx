import { useState } from 'react';
import styles from '@/styles/recordForm.module.css';
import useSaveUser from '@/hooks/useSaveUser';
import { MANAGES, ROLES } from '@/constants/appConstants';
import useLanguage from '@/hooks/useLanguage';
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
    const { t } = useLanguage();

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
                <FormField label={t('users.name')} error={errors.name && t(errors.name)} required>
                    <Input autoComplete="off" {...field('name')} />
                </FormField>
                <FormField label={t('users.username')} error={errors.username && t(errors.username)} required>
                    <Input autoComplete="off" dir="ltr" {...field('username')} />
                </FormField>
                <FormField label={t('users.email')} error={errors.email && t(errors.email)} required>
                    <Input type="email" autoComplete="off" dir="ltr" {...field('email')} />
                </FormField>
                <FormField label={t('users.role')} hint={isSelf ? t('users.ownRoleHint') : undefined} error={errors.role && t(errors.role)} required>
                    <Select disabled={roles.length < 2} options={roles.map((role) => ({ value: role, label: t(`roles.${role}`) }))} {...field('role')} />
                </FormField>
            </div>
            <FormField
                label={editing ? t('users.newPassword') : t('users.password')}
                hint={editing ? t('users.newPasswordHint') : t('users.passwordHint')}
                error={errors.password && t(errors.password)}
                required={!editing}
            >
                <PasswordInput autoComplete="new-password" {...field('password')} />
            </FormField>
            <div className={styles.actions}>
                <Button variant="ghost" onClick={onDone}>{t('users.cancel')}</Button>
                <Button type="submit" loading={saveUser.isPending}>{t('users.save')}</Button>
            </div>
        </form>
    );
};

export default UserForm;
