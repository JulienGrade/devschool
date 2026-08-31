"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import { Course, Order, money } from "@/lib/types";
export function Dashboard() {
  const [data, setData] = useState<{ courses: Course[]; orders: Order[] } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api<{ items: Course[] }>("/admin/courses"),
      api<{ items: Order[] }>("/admin/orders"),
    ])
      .then(([c, o]) => setData({ courses: c.items, orders: o.items }))
      .catch((e) => setError(message(e)));
  }, []);
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">L’atelier, côté équipe</span>
      <h1>On fait grandir les idées.</h1>
      <p className="muted">Un regard sur le catalogue et les 200 dernières commandes.</p>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {data ? (
        <>
          <div className="metrics">
            <div className="panel metric">
              <span className="muted">Parcours publiés</span>
              <strong>{data.courses.filter((c) => c.published).length}</strong>
            </div>
            <div className="panel metric">
              <span className="muted">Commandes payées</span>
              <strong>{data.orders.filter((o) => o.status === "paid").length}</strong>
            </div>
            <div className="panel metric">
              <span className="muted">Total simulé · 200 dernières commandes</span>
              <strong>
                {money(
                  data.orders
                    .filter((o) => o.status === "paid")
                    .reduce((n, o) => n + o.total_cents, 0),
                )}
              </strong>
            </div>
          </div>
          <div className="stack">
            <Link className="btn orange" href="/formations">
              Façonner les parcours{" "}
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
            <Link className="btn secondary" href="/commandes">
              Voir les commandes
            </Link>
          </div>
        </>
      ) : (
        !error && <p className="loading">Chargement des indicateurs…</p>
      )}
    </main>
  );
}
