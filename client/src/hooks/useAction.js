// A custom React hook for changes on the dashboard: it sends the change, shows if it worked,
// and loads the list again. Example: run(() => api.deleteUser(id), 'The account was deleted.');
// run returns true when the change worked.
import { useState } from 'react';

export function useAction(reload) {
  const [message, setMessage] = useState(null); // { ok: true or false, text }
  const [busy, setBusy] = useState(false); // true while the server works, so nobody clicks twice

  const run = async (action, doneText) => {
    let worked = true;
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: doneText });
    } catch (err) {
      worked = false;
      setMessage({ ok: false, text: err.message });
    }
    setBusy(false);
    reload();
    return worked;
  };

  return { message, busy, run };
}
