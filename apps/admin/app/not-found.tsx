import Link from 'next/link';
import { Message } from '../components/States';

export default function NotFound() {
  return (
    <>
      <header className="page-header">
        <h1>Page not found</h1>
      </header>
      <Message title="This admin page doesn't exist">
        <p>
          <Link href="/">Go to the overview</Link>
        </p>
      </Message>
    </>
  );
}
