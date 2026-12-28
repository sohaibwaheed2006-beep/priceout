// A small label with the name of a role.
import { ROLE_LABEL } from '../utils/roles.js';

const COLOR = {
  user: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  manager: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200',
  admin: 'bg-brand-100 text-brand-800 dark:bg-brand-500/20 dark:text-brand-200',
};

export function RoleBadge({ role }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-normal ${COLOR[role]}`}>{ROLE_LABEL[role]}</span>
  );
}
