import Link from 'next/link';
import { getCourses } from '@/lib/api';

// Rendered at build time and refreshed every 60 s (or on demand via /api/revalidate).
export const revalidate = 60;

export default async function Home() {
  const courses = await getCourses();
  const seatsLeft = courses.reduce((n, c) => n + Math.max(0, c.capacity - c.enrolled), 0);
  return (
    <>
      <section className="hero">
        <h1>Course Registration</h1>
        <p>{courses.length} courses open this semester. Pick your courses, check seat availability and register in seconds.</p>
        <Link href="/courses" className="btn">
          Browse courses
        </Link>
      </section>
      <ul className="stats" aria-label="Semester overview">
        <li className="stat">
          <div className="stat__value">{courses.length}</div>
          <div className="stat__label">Open courses</div>
        </li>
        <li className="stat">
          <div className="stat__value">{seatsLeft}</div>
          <div className="stat__label">Seats available</div>
        </li>
      </ul>
    </>
  );
}
