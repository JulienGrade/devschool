"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import { Course, money } from "@/lib/types";
const blank = {
  slug: "",
  title: "",
  summary: "",
  category: "Symfony",
  level: "Débutant",
  price_cents: 4900,
  duration_hours: 8,
  published: false,
};
export function CourseEditor() {
  const [items, setItems] = useState<Course[]>([]),
    [selected, setSelected] = useState<string | null>(null),
    [form, setForm] = useState(blank),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false);
  async function refresh() {
    const d = await api<{ items: Course[] }>("/admin/courses");
    setItems(d.items);
  }
  useEffect(() => {
    void refresh().catch((e) => setError(message(e)));
  }, []);
  function edit(c: Course) {
    setSelected(c.id);
    setForm(c);
    setSuccess("");
    document.getElementById("editor")?.scrollIntoView({ behavior: "smooth" });
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api(selected ? `/admin/courses/${selected}` : "/admin/courses", {
        method: selected ? "PUT" : "POST",
        body: JSON.stringify(form),
      });
      await refresh();
      setSuccess("Parcours enregistré.");
      setSelected(null);
      setForm(blank);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function field(key: keyof typeof blank, value: string | number | boolean) {
    setForm((old) => ({ ...old, [key]: value }));
  }
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">Chaque parcours commence par une idée</span>
      <h1>Le catalogue.</h1>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="notice success">
          {success}
        </p>
      )}
      <section className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Parcours</th>
              <th>Prix</th>
              <th>État</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.title}</strong>
                  <div className="small muted">
                    {c.category} · {c.level}
                  </div>
                </td>
                <td>{money(c.price_cents)}</td>
                <td>
                  <span className="tag">{c.published ? "Publié" : "Brouillon"}</span>
                </td>
                <td>
                  <div className="stack">
                    <button className="btn secondary" onClick={() => edit(c)}>
                      Modifier
                    </button>
                    <Link className="text-link" href={`/formations/${c.id}/lecons`}>
                      Leçons{" "}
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
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel" id="editor">
        <h2>{selected ? "Retravailler ce parcours" : "Faire naître un parcours"}</h2>
        <form onSubmit={submit}>
          <div className="split">
            <div>
              <div className="field">
                <label htmlFor="title">Titre</label>
                <input
                  id="title"
                  value={form.title}
                  onChange={(e) => field("title", e.target.value)}
                  required
                  minLength={3}
                  maxLength={180}
                />
              </div>
              <div className="field">
                <label htmlFor="slug">Slug · adresse de la formation</label>
                <input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => field("slug", e.target.value)}
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  minLength={2}
                  maxLength={120}
                />
              </div>
              <div className="field">
                <label htmlFor="summary">Présentation</label>
                <textarea
                  id="summary"
                  value={form.summary}
                  onChange={(e) => field("summary", e.target.value)}
                  required
                  minLength={10}
                  maxLength={5000}
                />
              </div>
            </div>
            <div>
              <div className="field">
                <label htmlFor="category">Catégorie</label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => field("category", e.target.value)}
                >
                  {["Symfony", "Frontend", "Données", "DevOps", "JavaScript", "Architecture"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </div>
              <div className="field">
                <label htmlFor="level">Niveau</label>
                <select
                  id="level"
                  value={form.level}
                  onChange={(e) => field("level", e.target.value)}
                >
                  {["Débutant", "Intermédiaire", "Avancé"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="price">Prix en centimes · 4900 = 49 €</label>
                <input
                  id="price"
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  value={form.price_cents}
                  onChange={(e) => field("price_cents", Number(e.target.value))}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="hours">Durée en heures</label>
                <input
                  id="hours"
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={form.duration_hours}
                  onChange={(e) => field("duration_hours", Number(e.target.value))}
                  required
                />
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => field("published", e.target.checked)}
                />
                Publier dans la boutique
              </label>
            </div>
          </div>
          <div className="stack">
            <button className="btn orange" disabled={busy}>
              {busy ? "Enregistrement…" : "Enregistrer le parcours"}
            </button>
            {selected && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setSelected(null);
                  setForm(blank);
                }}
              >
                Annuler la modification
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
