// The form on the users page where an admin makes an account and chooses its role.
import { useId, useState } from 'react';
import { FormField, PasswordField } from '../../components/FormField.jsx';
import { MailIcon, UserIcon } from '../../components/Icons.jsx';
import { ROLES, ROLE_LABEL } from '../../utils/roles.js';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'manager' };

export function AddAccount({ busy, onSubmit, onCancel }) {
  const roleId = useId();
  const [form, setForm] = useState(EMPTY_FORM);

  // The value and onChange of one input
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="card mt-4 p-5">
      <h3 className="font-semibold">New account</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <FormField label="Name" icon={UserIcon} minLength={2} maxLength={50} autoComplete="off" {...field('name')} />
        <FormField label="Email" icon={MailIcon} type="email" maxLength={100} autoComplete="off" {...field('email')} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint="Give it to the person, who can change it in the profile."
          {...field('password')}
        />
        <div>
          <label htmlFor={roleId} className="block text-sm font-medium">
            Role
          </label>
          <select id={roleId} {...field('role')} className="input mt-1 py-3">
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABEL[role]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-5 flex gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          Create account
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
