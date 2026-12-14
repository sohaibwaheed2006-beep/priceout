// The logged-in user, shared with every component through React Context.
// Logging in is optional: user is null for a visitor, and the rest of the website still works.
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // false until the server has told us who we are

  // When the app starts, ask the server if the login cookie belongs to somebody
  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null)) // server not reachable: continue as a visitor
      .finally(() => setReady(true));
  }, []);

  // These throw an Error with a readable message when they fail (shown by the form)
  async function login(details) {
    const data = await api.login(details);
    setUser(data.user);
  }

  async function signup(details) {
    const data = await api.signup(details);
    setUser(data.user);
  }

  async function logout() {
    await api.logout();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, ready, login, signup, logout }}>{children}</AuthContext.Provider>;
}

/** Use in any component: const { user, ready, login, signup, logout } = useAuth(); */
export function useAuth() {
  return useContext(AuthContext);
}
