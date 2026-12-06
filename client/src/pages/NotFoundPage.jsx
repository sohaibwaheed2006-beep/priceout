// Shown for any address that is not one of our pages.
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/StateMessages.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page py-16">
      <EmptyState
        icon="🗺️"
        title="Page not found"
        message="The page you are looking for does not exist."
        action={<Link to="/" className="btn-primary">Back to home</Link>}
      />
    </div>
  );
}
