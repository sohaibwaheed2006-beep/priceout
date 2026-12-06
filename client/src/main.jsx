// Starting point of the React app. It puts <App /> inside the page's <div id="root">.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LocationProvider } from './context/LocationContext.jsx';
import './index.css';

// BrowserRouter: page changes without reloading.
// ThemeProvider and LocationProvider: shared data (light/dark mode, shopper's location) for every page.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <LocationProvider>
          <App />
        </LocationProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
