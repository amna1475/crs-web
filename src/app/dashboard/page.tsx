import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, readSession } from '@/lib/auth';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  if (!email) redirect('/login');
  return (
    <>
      <h1>Dashboard</h1>
      <p>Signed in as {email}.</p>
    </>
  );
}
