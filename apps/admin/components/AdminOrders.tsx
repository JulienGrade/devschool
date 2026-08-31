"use client";
import { useState, useEffect } from "react";
import { api, message } from "@/lib/api";
import { Order, money } from "@/lib/types";
export function AdminOrders() {
  const [items, setItems] = useState<Order[]>([]),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    api<{ items: Order[] }>("/admin/orders")
      .then((d) => setItems(d.items))
      .catch((e) => setError(message(e)));
  }, []);
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">Les projets qui démarrent</span>
      <h1>Les commandes.</h1>
      <p className="muted">
        Les 200 dernières commandes. Les montants correspondent à des simulations.
      </p>
      <div className="filters">
        <label className="visually-hidden" htmlFor="status">
          État des commandes
        </label>
        <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les états</option>
          <option value="paid">Payées</option>
          <option value="pending">En attente</option>
          <option value="declined">Refusées</option>
        </select>
      </div>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <section className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date / Référence</th>
              <th>Client</th>
              <th>Parcours</th>
              <th>Total</th>
              <th>État</th>
            </tr>
          </thead>
          <tbody>
            {items
              .filter((o) => !status || o.status === status)
              .map((o) => (
                <tr key={o.id}>
                  <td>
                    {new Date(o.created_at).toLocaleDateString("fr-FR")}
                    <div className="small code">{o.id.slice(0, 12)}</div>
                  </td>
                  <td className="small code">{o.user_id}</td>
                  <td>
                    {o.items.map((c) => (
                      <div key={c.id}>{c.title}</div>
                    ))}
                  </td>
                  <td>{money(o.total_cents)}</td>
                  <td>
                    <span className="tag">
                      {o.status === "paid"
                        ? "Payée"
                        : o.status === "pending"
                          ? "En attente"
                          : "Refusée"}
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!items.length && !error && <p className="muted">Aucune commande pour le moment.</p>}
      </section>
    </main>
  );
}
