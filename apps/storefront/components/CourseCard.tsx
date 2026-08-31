import Link from "next/link";
import { Course, money } from "@/lib/types";
const labels: Record<string, string> = {
  Symfony: "sf",
  Frontend: "</>",
  Données: "SQL",
  DevOps: "$_",
  JavaScript: "JS",
  Architecture: "{ }",
};
export function CourseCard({ course, index = 0 }: { course: Course; index?: number }) {
  return (
    <article className="card">
      <Link
        href={`/formations/${course.slug}`}
        className="card-visual"
        tabIndex={-1}
        aria-hidden="true"
      >
        <span className="course-number">PARCOURS / {String(index + 1).padStart(2, "0")}</span>
        <span>{labels[course.category] || "{ }"}</span>
        <span className="course-visual-note">à vous de construire.</span>
      </Link>
      <div className="card-body">
        <div className="tags">
          <span className="tag">{course.category}</span>
          <span className="tag orange">{course.level}</span>
          <span className="tag">{course.duration_hours} h</span>
        </div>
        <h3>
          <Link href={`/formations/${course.slug}`}>{course.title}</Link>
        </h3>
        <p>
          {course.summary.slice(0, 145)}
          {course.summary.length > 145 ? "…" : ""}
        </p>
        <div className="card-bottom">
          <span className="price">{money(course.price_cents)}</span>
          <Link className="course-link" href={`/formations/${course.slug}`}>
            Explorer{" "}
            <span aria-hidden="true">
              <svg aria-hidden="true" className="arrow-icon" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 19 19 5M5 5h14v14"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
