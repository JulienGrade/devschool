import { LessonEditor } from "@/components/LessonEditor";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <LessonEditor courseId={(await params).id} />;
}
