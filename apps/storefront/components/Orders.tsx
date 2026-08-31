"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import { Order, money } from "@/lib/types";
import { useSession } from "./Session";
export function Orders() {
  const { user, loading } = useSession();
  const [items, setItems] = useState<Order[]>([]),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    if (user)
      api<{ items: Order[] }>("/orders")
        .then((d) => setItems(d.items))
        .catch((e) => setError(message(e)))
        .finally(() => setReady(true));
  }, [user]);
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">Votre parcours, noir sur blanc</span>
      <h1>Mes commandes.</h1>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {loading ? (
        <p className="loading">Chargement…</p>
      ) : !user ? (
        <Link className="btn" href="/connexion">
          Me connecter
        </Link>
      ) : !ready ? (
        <p>Chargement des commandes…</p>
      ) : items.length ? (
        <section className="panel">
          {items.map((o) => (
            <div className="row" key={o.id}>
              <div>
                <h3>
                  <Link href={`/commandes/${o.id}`}>{o.items.map((c) => c.title).join(" + ")}</Link>
                </h3>
                <span className="small muted">
                  {new Date(o.created_at).toLocaleDateString("fr-FR")} ·{" "}
                  {o.status === "paid"
                    ? "Payée"
                    : o.status === "declined"
                      ? "Refusée"
                      : "En attente"}
                </span>
              </div>
              <div>
                <strong>{money(o.total_cents)}</strong>
                <div>
                  <Link className="text-link small" href={`/commandes/${o.id}`}>
                    Voir la commande{" "}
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
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="empty">
          <h2>Le premier projet vous attend.</h2>
          <Link className="btn orange" href="/">
            Explorer les parcours
          </Link>
        </div>
      )}
    </main>
  );
}
