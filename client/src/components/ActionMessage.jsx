// The green or red line that tells if a change on the dashboard worked (see hooks/useAction.js).
import { AlertIcon, CheckIcon } from './Icons.jsx';

export function ActionMessage({ message }) {
  if (!message) return null;
  const Icon = message.ok ? CheckIcon : AlertIcon;
  const color = message.ok
    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200'
    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300';
  return (
    <p className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-sm ${color}`} role={message.ok ? 'status' : 'alert'}>
      <Icon className="h-5 w-5 shrink-0" />
      <span className="min-w-0 break-words">{message.text}</span>
    </p>
  );
}
