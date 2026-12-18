import CoursesTable from '@/features/courses/CoursesTable';

export const metadata = { title: 'Courses' };

export default function CoursesPage() {
  return (
    <>
      <h1>Courses</h1>
      <CoursesTable />
    </>
  );
}
