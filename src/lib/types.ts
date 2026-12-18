export type Course = {
  code: string;
  title: string;
  enrolled: number;
  capacity: number;
};

export type CoursesResponse = {
  data: Course[];
  meta: { page: number; totalPages: number };
};
