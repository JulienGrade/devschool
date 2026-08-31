"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import { Order, money } from "@/lib/types";
import { useCart } from "./Cart";
const statusLabel = { pending: "En attente", paid: "Payée", declined: "Paiement refusé" };
export function OrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { remove } = useCart();
  useEffect(() => {
    api<Order>(`/orders/${id}`)
      .then(setOrder)
      .catch((e) => setError(message(e)));
  }, [id]);
  async function pay(outcome: string) {
    setBusy(true);
    setError("");
    try {
      const o = await api<Order>(`/orders/${id}/pay`, {
        method: "POST",
        body: JSON.stringify({ outcome }),
      });
      setOrder(o);
      if (o.status === "paid") {
        o.items.forEach((c) => remove(c.id));
        try {
          sessionStorage.removeItem("devschool-checkout-key");
        } catch {}
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">La dernière étape avant de démarrer</span>
      <h1>Votre commande.</h1>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {order ? (
        <div className="split">
          <section className="panel">
            <p className="small muted code">Référence {order.id}</p>
            <span className="tag orange">{statusLabel[order.status]}</span>
            {order.items.map((c) => (
              <div className="row" key={c.id}>
                <strong>{c.title}</strong>
                <span>{money(c.price_cents)}</span>
              </div>
            ))}
            <div className="row">
              <strong>Total confirmé</strong>
              <strong className="price">{money(order.total_cents)}</strong>
            </div>
          </section>
          <aside className="panel">
            {order.status === "paid" ? (
              <>
                <h2>À vous de jouer.</h2>
                <p className="notice success" role="status">
                  Commande confirmée. L’ouverture des accès peut prendre quelques secondes.
                </p>
                <Link className="btn orange" href="/mes-formations">
                  Entrer dans mon atelier{" "}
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
              </>
            ) : (
              <>
                <h2>Paiement de démonstration</h2>
                <p className="muted">
                  Choisissez un résultat pour tester le parcours. Aucune carte bancaire, aucun
                  prélèvement.
                </p>
                {order.status === "declined" && (
                  <p className="notice error">Simulation refusée. Vous pouvez réessayer.</p>
                )}
                <div className="stack">
                  <button
                    className="btn orange"
                    disabled={busy}
                    onClick={() => void pay("success")}
                  >
                    {busy ? "Un instant…" : "Simuler un paiement accepté"}
                  </button>
                  <button
                    className="btn ghost"
                    disabled={busy}
                    onClick={() => void pay("declined")}
                  >
                    Simuler un refus
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      ) : (
        !error && <p className="loading">Chargement de la commande…</p>
      )}
    </main>
  );
}
