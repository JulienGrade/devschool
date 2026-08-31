"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import type { Lesson } from "@/lib/types";
export function LessonReader({ courseId }: { courseId: string }) {
  const [data, setData] = useState<{ course: { course_title: string }; lessons: Lesson[] } | null>(
      null,
    ),
    [current, setCurrent] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ course: { course_title: string }; lessons: Lesson[] }>(`/learning/courses/${courseId}`)
      .then(setData)
      .catch((e) => setError(message(e)));
  }, [courseId]);
  const lesson = data?.lessons[current];
  async function toggle() {
    if (!lesson || !data) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ completed: boolean }>(`/learning/lessons/${lesson.id}/complete`, {
        method: "POST",
        body: JSON.stringify({ completed: !lesson.completed }),
      });
      setData({
        ...data,
        lessons: data.lessons.map((l) =>
          l.id === lesson.id ? { ...l, completed: r.completed } : l,
        ),
      });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" className="shell section">
      <Link className="text-link" href="/mes-formations">
        ← Retour à mon atelier
      </Link>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {data ? (
        <>
          <div className="section-title" style={{ marginTop: 24 }}>
            <div>
              <span className="eyebrow">Le projet prend forme</span>
              <h1 style={{ fontSize: 34 }}>{data.course.course_title}</h1>
            </div>
            <span className="tag">
              {data.lessons.filter((l) => l.completed).length} / {data.lessons.length} leçons
            </span>
          </div>
          {lesson ? (
            <div className="split">
              <article className="panel">
                <span className="eyebrow">Étape {lesson.position}</span>
                <h2>{lesson.title}</h2>
                <div className="lesson-content">{lesson.content}</div>
                <div className="stack">
                  <button
                    disabled={busy}
                    className={lesson.completed ? "btn secondary" : "btn orange"}
                    onClick={() => void toggle()}
                  >
                    {lesson.completed ? "Terminée · Marquer à revoir" : "J’ai terminé cette étape"}
                  </button>
                  {current < data.lessons.length - 1 && (
                    <button className="btn ghost" onClick={() => setCurrent((c) => c + 1)}>
                      Étape suivante →
                    </button>
                  )}
                </div>
              </article>
              <aside className="panel">
                <h3>Le fil du projet</h3>
                <nav className="lesson-nav" aria-label="Leçons">
                  {data.lessons.map((l, i) => (
                    <button
                      className={i === current ? "active" : ""}
                      aria-current={i === current ? "step" : undefined}
                      key={l.id}
                      onClick={() => setCurrent(i)}
                    >
                      {String(l.position).padStart(2, "0")} / {l.title}
                      <span className="small muted">{l.completed ? " · Terminée" : ""}</span>
                    </button>
                  ))}
                </nav>
              </aside>
            </div>
          ) : (
            <div className="empty">Les leçons de ce parcours arrivent bientôt.</div>
          )}
        </>
      ) : (
        !error && <p className="loading">Ouverture du cours…</p>
      )}
    </main>
  );
}
