import Link from 'next/link';
import { StateMessage } from '../components/StateViews';

export default function NotFound() {
  return (
    <>
      <header className="page-header">
        <h1>Page not found</h1>
      </header>
      <StateMessage
        title="This page doesn't exist or is no longer available"
        body="The link may be old, or the profile or listing may have been removed or made private."
        action={
          <Link className="button" href="/discover">
            Go to Discover
          </Link>
        }
      />
    </>
  );
}
