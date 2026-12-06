// Light / dark mode, shared with every component through React Context.
import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'pricescout-theme';
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  // index.html already set the saved theme before React started, so we read it from <html>
  const [theme, setTheme] = useState(document.documentElement.classList.contains('dark') ? 'dark' : 'light');

  // Whenever the theme changes, add or remove the "dark" class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    // Remember the choice for the next visit (may fail in private browsing; the theme still works now)
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

/** Use in any component: const { theme, toggleTheme } = useTheme(); */
export function useTheme() {
  return useContext(ThemeContext);
}
