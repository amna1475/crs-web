import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SignOutButton from '@/components/SignOutButton';
import { COOKIE, readSession } from '@/lib/auth';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  if (!email) redirect('/login');
  return (
    <div className="card">
      <h1>Dashboard</h1>
      <p className="lead">Signed in as {email}.</p>
      <div className="row-actions">
        <a href="/courses" className="btn">
          Register for courses
        </a>
        <SignOutButton />
      </div>
    </div>
  );
}
