// "Is this a good price?" page: the shopper types a product name and the price a shop is asking.
// The form itself is the PriceCheckPanel component (also used on the product page).
import { useSearchParams } from 'react-router-dom';
import { PriceCheckPanel } from '../components/PriceCheckPanel.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function PriceCheckPage() {
  useDocumentTitle('Check a price');
  const [params] = useSearchParams();
  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Is this a good price?</h1>
        <p className="mt-1 mb-6 text-slate-600 dark:text-slate-400">
          Tell us what you are about to buy and the price you were quoted. We compare it with every store and show the address
          of the nearest branch that sells it cheaper.
        </p>
        <PriceCheckPanel initialQuery={params.get('q') || ''} />
      </div>
    </div>
  );
}
