"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import type { Enrollment } from "@/lib/types";
import { useSession } from "./Session";
export function MyCourses() {
  const { user, loading } = useSession();
  const [items, setItems] = useState<Enrollment[]>([]),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const d = await api<{ items: Enrollment[] }>("/learning/courses");
      setItems(d.items);
      setError("");
    } catch (e) {
      setError(message(e));
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    if (!user) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 5000);
    return () => clearInterval(timer);
  }, [user, refresh]);
  return (
    <main id="main-content" className="shell section">
      <div className="section-title">
        <div>
          <span className="eyebrow">Bienvenue dans votre atelier</span>
          <h1>Les mains dans le code.</h1>
        </div>
        {user && (
          <button className="btn secondary" onClick={() => void refresh()}>
            Actualiser les accès
          </button>
        )}
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p>Chargement…</p>
      ) : !user ? (
        <Link className="btn" href="/connexion">
          Me connecter pour retrouver mes cours
        </Link>
      ) : !ready ? (
        <p className="loading">On ouvre l’atelier…</p>
      ) : items.length ? (
        <div className="grid">
          {items.map((e, i) => {
            const pct = e.lesson_count
              ? Math.round((Number(e.completed_count) / Number(e.lesson_count)) * 100)
              : 0;
            return (
              <article className="card" key={e.course_id}>
                <div className="card-visual">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="card-body">
                  <h2>{e.course_title}</h2>
                  <p className="muted">
                    {e.completed_count} / {e.lesson_count} leçons terminées
                  </p>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label={`Progression ${e.course_title}`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: pct + "%" }} />
                  </div>
                  <Link className="btn orange" href={`/apprendre/${e.course_id}`}>
                    {pct === 100 ? "Revenir sur le parcours" : "Continuer à construire"}{" "}
                    <svg aria-hidden="true" className="arrow-icon" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 19 19 5M5 5h14v14"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <h2>Votre établi est prêt.</h2>
          <p className="muted">
            Après un achat, votre formation apparaît ici automatiquement. Si vous venez de payer,
            patientez quelques secondes.
          </p>
          <Link className="btn orange" href="/">
            Trouver mon premier parcours{" "}
            <svg aria-hidden="true" className="arrow-icon" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 19 19 5M5 5h14v14"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      )}
    </main>
  );
}
