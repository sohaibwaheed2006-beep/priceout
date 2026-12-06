// Sets the browser tab title, e.g. "Shops near me · PriceScout"
import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · PriceScout` : 'PriceScout Pakistan: compare prices and find shops near you';
  }, [title]);
}
