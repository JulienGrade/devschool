"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Course, money } from "@/lib/types";
import { api, message } from "@/lib/api";
import { useCart } from "./Cart";
export function CourseDetail({ slug }: { slug: string }) {
  const [course, setCourse] = useState<Course | null>(null),
    [error, setError] = useState("");
  const { items, add } = useCart();
  useEffect(() => {
    let alive = true;
    api<Course>(`/courses/${encodeURIComponent(slug)}`)
      .then((c) => {
        if (alive) setCourse(c);
      })
      .catch((e) => {
        if (alive) setError(message(e));
      });
    return () => {
      alive = false;
    };
  }, [slug]);
  if (error)
    return (
      <main id="main-content" className="shell section">
        <p role="alert" className="notice error">
          {error}
        </p>
        <Link href="/">Retour aux formations</Link>
      </main>
    );
  if (!course)
    return (
      <main id="main-content" className="shell loading">
        Chargement du parcours…
      </main>
    );
  const added = items.some((c) => c.id === course.id);
  return (
    <main id="main-content" className="shell section">
      <Link className="text-link" href="/">
        ← Tous les parcours
      </Link>
      <div className="split" style={{ marginTop: 30 }}>
        <article className="panel course-description">
          <div className="tags">
            <span className="tag">{course.category}</span>
            <span className="tag orange">{course.level}</span>
          </div>
          <h1>{course.title}</h1>
          <p className="lead">{course.summary}</p>
          <h2>Apprendre en faisant.</h2>
          <p>
            Des notions expliquées, des exemples à explorer et des exercices pour passer de « j’ai
            compris » à « je sais le faire ».
          </p>
          <p className="muted">
            Les contenus de ce projet sont des leçons de démonstration textuelles. Ce ne sont pas
            des formations vidéo complètes.
          </p>
          <div className="course-promise">
            <strong>{course.duration_hours} heures pour avancer</strong>
            <span>Accès personnel · Progression sauvegardée · À votre rythme</span>
          </div>
        </article>
        <aside>
          <div className="panel summary">
            <span className="eyebrow">Votre prochain projet</span>
            <div className="price big-price">{money(course.price_cents)}</div>
            <p className="muted">Paiement simulé pour cette démonstration.</p>
            {added ? (
              <Link className="btn orange" href="/panier">
                Retrouver mon panier
              </Link>
            ) : (
              <button
                className="btn orange"
                disabled={items.length >= 20}
                onClick={() => add(course)}
              >
                C’est parti, je me lance{" "}
                <svg aria-hidden="true" className="arrow-icon" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 19 19 5M5 5h14v14"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
            {items.length >= 20 && !added && (
              <p className="small">20 formations maximum par panier.</p>
            )}
            <p className="small muted" style={{ marginTop: 15 }}>
              Votre accès s’ouvre automatiquement après confirmation de la commande.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
