"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./Cart";
import { useSession } from "./Session";
import { api, message } from "@/lib/api";
import { Order, money } from "@/lib/types";
export function Basket() {
  const { items, ready, remove } = useCart();
  const { user } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const fingerprint = items
    .map((c) => c.id)
    .sort()
    .join(",");
  useEffect(() => {
    try {
      const last = sessionStorage.getItem("devschool-basket-fingerprint");
      if (last !== fingerprint) {
        sessionStorage.removeItem("devschool-checkout-key");
        sessionStorage.setItem("devschool-basket-fingerprint", fingerprint);
      }
    } catch {}
  }, [fingerprint]);
  async function checkout() {
    setBusy(true);
    setError("");
    try {
      let key = sessionStorage.getItem("devschool-checkout-key");
      if (!key) {
        key = crypto.randomUUID();
        sessionStorage.setItem("devschool-checkout-key", key);
      }
      const order = await api<Order>("/orders", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: JSON.stringify({ courseIds: items.map((c) => c.id) }),
      });
      router.push(`/commandes/${order.id}`);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <main id="main-content" className="shell loading">
        Ouverture du panier…
      </main>
    );
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">Vos prochaines idées prennent forme</span>
      <h1>Dans votre boîte à projets.</h1>
      {items.length ? (
        <div className="split">
          <section className="panel">
            {items.map((c) => (
              <div className="row" key={c.id}>
                <div>
                  <h3>
                    <Link href={`/formations/${c.slug}`}>{c.title}</Link>
                  </h3>
                  <span className="muted small">
                    {c.category} · {c.duration_hours} h
                  </span>
                  <div>
                    <button className="remove-link" onClick={() => remove(c.id)}>
                      Retirer
                    </button>
                  </div>
                </div>
                <strong>{money(c.price_cents)}</strong>
              </div>
            ))}
          </section>
          <aside>
            <div className="panel summary">
              <h2>Prêt à construire ?</h2>
              <div className="row">
                <span>Total indicatif</span>
                <strong className="price">
                  {money(items.reduce((s, c) => s + c.price_cents, 0))}
                </strong>
              </div>
              <p className="small muted">
                Le prix en vigueur sera confirmé à la création de la commande.
              </p>
              {error && (
                <p role="alert" className="notice error">
                  {error}
                </p>
              )}
              {user ? (
                <button className="btn orange" disabled={busy} onClick={() => void checkout()}>
                  {busy ? (
                    "Préparation…"
                  ) : (
                    <>
                      Confirmer mon panier{" "}
                      <svg
                        aria-hidden="true"
                        className="arrow-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M5 19 19 5M5 5h14v14"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  )}
                </button>
              ) : (
                <Link className="btn orange" href="/connexion">
                  Me connecter pour continuer
                </Link>
              )}
              <p className="small muted" style={{ marginTop: 16 }}>
                Aucun paiement réel. Une simulation vous sera proposée.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <div className="empty">
          <h2>Une page blanche, pour l’instant.</h2>
          <p className="muted">Il ne manque que votre prochain défi.</p>
          <Link className="btn orange" href="/#formations">
            Explorer les formations{" "}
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
