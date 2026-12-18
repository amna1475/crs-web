import Link from 'next/link';
import { getCourses } from '@/lib/api';

// Rendered at build time and refreshed every 60 s (or on demand via /api/revalidate).
export const revalidate = 60;

export default async function Home() {
  const courses = await getCourses();
  return (
    <>
      <h1>Course Registration</h1>
      <p>{courses.length} courses open this semester.</p>
      <p>
        <Link href="/courses">Browse courses</Link>
      </p>
    </>
  );
}
