import type { Metadata } from 'next';
import Link from 'next/link';
import { PostComposer } from '../../../components/feed/PostComposer';

export const metadata: Metadata = { title: 'Write a post' };

export default function NewPostPage() {
  return (
    <div className="stack profile">
      <p>
        <Link href="/">‹ Back to Home</Link>
      </p>
      <header className="page-header">
        <h1>Write a post</h1>
        <p className="muted">
          Share an update, progress on a project, or a request for collaborators.
        </p>
      </header>
      <p className="banner" role="note">
        Draft only. There are no member accounts yet, so nothing is posted and no one else can see
        what you write. It is kept on this device.
      </p>
      <PostComposer />
    </div>
  );
}
