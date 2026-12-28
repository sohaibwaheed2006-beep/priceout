// Inputs for the login, sign up and change password forms.
import { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from './Icons.jsx';

// One input with its label and icon. hint = a small grey text under it, error = a red one.
// children = something on the right side (the show password button).
export function FormField({ label, icon: Icon, hint, error, children, ...inputProps }) {
  const id = useId(); // connects the label and the text under it to the input
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative mt-1">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`input py-3 pl-11 ${children ? 'pr-11' : ''}`}
          {...inputProps}
        />
        {children}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={`mt-1 text-xs ${error ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

// A password input with a button that shows or hides the text
export function PasswordField(props) {
  const [visible, setVisible] = useState(false);
  return (
    <FormField
      icon={LockIcon}
      type={visible ? 'text' : 'password'}
      placeholder="At least 8 characters"
      minLength={8}
      maxLength={100}
      {...props}
    >
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </FormField>
  );
}
