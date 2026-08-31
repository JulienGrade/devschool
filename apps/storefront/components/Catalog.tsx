"use client";
import { useEffect, useState } from "react";
import { api, message } from "@/lib/api";
import type { Course } from "@/lib/types";
import { CourseCard } from "./CourseCard";
export function Catalog() {
  const [q, setQ] = useState(""),
    [category, setCategory] = useState(""),
    [level, setLevel] = useState(""),
    [page, setPage] = useState(1),
    [data, setData] = useState<{ items: Course[]; total: number }>({ items: [], total: 0 }),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api<{ items: Course[]; total: number }>(
        `/courses?${new URLSearchParams({ q, category, level, page: String(page) })}`,
      )
        .then((d) => {
          if (alive) {
            setData(d);
            setError("");
          }
        })
        .catch((e) => {
          if (alive) setError(message(e));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, 200);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, category, level, page]);
  return (
    <section id="formations" className="shell section">
      <div className="section-title">
        <div>
          <span className="eyebrow">01 / Choisissez votre terrain de jeu</span>
          <h2>On construit quoi, aujourd’hui ?</h2>
        </div>
        <span className="muted small">{data.total} parcours · À votre rythme</span>
      </div>
      <div className="filters">
        <label className="visually-hidden" htmlFor="search">
          Rechercher une formation
        </label>
        <input
          id="search"
          value={q}
          placeholder="Une techno, une envie, un projet…"
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <label className="visually-hidden" htmlFor="category">
          Catégorie
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Toutes les technos</option>
          {["Symfony", "Frontend", "Données", "DevOps", "JavaScript", "Architecture"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label className="visually-hidden" htmlFor="level">
          Niveau
        </label>
        <select
          id="level"
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tous les niveaux</option>
          {["Débutant", "Intermédiaire", "Avancé"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {error ? (
        <p role="alert" className="notice error">
          {error}
        </p>
      ) : loading ? (
        <p role="status" className="loading">
          On prépare votre prochain défi…
        </p>
      ) : data.items.length ? (
        <div className="grid">
          {data.items.map((c, i) => (
            <CourseCard key={c.id} course={c} index={(page - 1) * 12 + i} />
          ))}
        </div>
      ) : (
        <div className="empty">Pas de parcours pour cette recherche. Essayez une autre piste.</div>
      )}
      {data.total > 12 && (
        <div className="pagination">
          <button
            className="btn secondary"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Précédent
          </button>
          <span>Page {page}</span>
          <button
            className="btn secondary"
            disabled={page * 12 >= data.total}
            onClick={() => setPage((p) => p + 1)}
          >
            Suivant
          </button>
        </div>
      )}
    </section>
  );
}
