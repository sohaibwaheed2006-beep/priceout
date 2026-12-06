// The shopper's location (from the browser's GPS), shared with every component through React Context.
// Used to list nearby shops and their distance.
import { createContext, useContext, useEffect, useState } from 'react';

// Used until the browser gives us the real location (central Islamabad)
const DEFAULT_LOCATION = { lat: 33.6938, lng: 73.0489, label: 'Islamabad (default)' };

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  // status: idle | locating | located | denied | unsupported
  const [status, setStatus] = useState('idle');

  // Asks the browser for the location (the browser shows its own permission popup)
  function locate() {
    if (!('geolocation' in navigator)) {
      setStatus('unsupported');
      return;
    }
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude, label: 'Your location' });
        setStatus('located');
      },
      () => setStatus('denied'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  }

  // Ask once when the app starts
  useEffect(() => {
    locate();
  }, []);

  // isDefault = true while we are still using the Islamabad location
  const value = { location, status, locate, isDefault: status !== 'located' };
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

/** Use in any component: const { location, status, locate, isDefault } = useUserLocation(); */
export function useUserLocation() {
  return useContext(LocationContext);
}
