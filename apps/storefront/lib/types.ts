export type User = { id: string; name: string; email: string; role: "student" | "admin" };
export type Course = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  level: string;
  price_cents: number;
  duration_hours: number;
  published: boolean;
};
export type Order = {
  id: string;
  user_id: string;
  items: Pick<Course, "id" | "title" | "price_cents">[];
  total_cents: number;
  status: "pending" | "paid" | "declined";
  created_at: string;
};
export type Enrollment = {
  course_id: string;
  course_title: string;
  lesson_count: number;
  completed_count: number;
  order_id: string;
};
export type Lesson = {
  id: string;
  course_id: string;
  position: number;
  title: string;
  content: string;
  completed?: boolean;
};
export const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
