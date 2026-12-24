import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import CoursesTable from '@/features/courses/CoursesTable';
import { COOKIE, readSession } from '@/lib/auth';

export const metadata = { title: 'Courses' };

export default async function CoursesPage() {
  if (!readSession((await cookies()).get(COOKIE)?.value)) redirect('/login');
  return (
    <>
      <h1>Courses</h1>
      <p className="lead">Choose a course and register. Seat counts update after each registration.</p>
      <CoursesTable />
    </>
  );
}
