// Starting point of the React app. It puts <App /> inside the page's <div id="root">.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LocationProvider } from './context/LocationContext.jsx';
import './index.css';

// BrowserRouter: page changes without reloading.
// ThemeProvider, LocationProvider and AuthProvider: shared data for every page
// (light/dark mode, the shopper's location and the logged-in user).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <LocationProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </LocationProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
