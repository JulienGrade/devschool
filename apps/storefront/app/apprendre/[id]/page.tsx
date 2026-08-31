import { LessonReader } from "@/components/LessonReader";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <LessonReader courseId={(await params).id} />;
}
