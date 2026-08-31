"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { api, message } from "@/lib/api";
import type { Lesson } from "@/lib/types";
export function LessonEditor({ courseId }: { courseId: string }) {
  const [items, setItems] = useState<Lesson[]>([]),
    [selected, setSelected] = useState<string | null>(null),
    [form, setForm] = useState({ position: 1, title: "", content: "" }),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    const d = await api<{ items: Lesson[] }>(`/learning/admin/lessons?courseId=${courseId}`);
    setItems(d.items);
    return d.items;
  }, [courseId]);
  useEffect(() => {
    refresh()
      .then((rows) =>
        setForm((f) => ({
          ...f,
          position: rows.length ? Math.max(...rows.map((l) => l.position)) + 1 : 1,
        })),
      )
      .catch((e) => setError(message(e)));
  }, [refresh]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api(selected ? `/learning/admin/lessons/${selected}` : "/learning/admin/lessons", {
        method: selected ? "PUT" : "POST",
        body: JSON.stringify({ ...form, course_id: courseId }),
      });
      const rows = await refresh();
      setForm({
        position: Math.max(...rows.map((l) => l.position), 0) + 1,
        title: "",
        content: "",
      });
      setSelected(null);
      setSuccess("Leçon enregistrée.");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" className="shell section">
      <Link className="text-link" href="/formations">
        ← Retour au catalogue
      </Link>
      <h1 style={{ marginTop: 25 }}>Le fil du parcours.</h1>
      <p className="small muted code">Formation {courseId}</p>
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
      <div className="split">
        <section className="panel">
          <h2>{selected ? "Retravailler une leçon" : "Ajouter une étape"}</h2>
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="position">Position</label>
              <input
                id="position"
                type="number"
                min={1}
                max={1000}
                value={form.position}
                onChange={(e) => setForm({ ...form, position: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="lesson-title">Titre de la leçon</label>
              <input
                id="lesson-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                minLength={2}
                maxLength={180}
              />
            </div>
            <div className="field">
              <label htmlFor="content">Contenu · texte brut, exemples de code inclus</label>
              <textarea
                id="content"
                style={{ minHeight: 330 }}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                required
                minLength={10}
                maxLength={50000}
              />
            </div>
            <div className="stack">
              <button className="btn orange" disabled={busy}>
                {busy ? "Enregistrement…" : "Enregistrer cette étape"}
              </button>
              {selected && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setSelected(null);
                    setForm({
                      position: Math.max(...items.map((l) => l.position), 0) + 1,
                      title: "",
                      content: "",
                    });
                  }}
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        </section>
        <aside className="panel">
          <h2>Les étapes actuelles</h2>
          {items.length ? (
            items.map((l) => (
              <div className="row" key={l.id}>
                <div>
                  <strong>
                    {l.position}. {l.title}
                  </strong>
                  <p className="small muted">{l.content.slice(0, 100)}…</p>
                </div>
                <button
                  className="btn secondary"
                  onClick={() => {
                    setSelected(l.id);
                    setForm(l);
                  }}
                >
                  Modifier
                </button>
              </div>
            ))
          ) : (
            <p className="muted">Le parcours attend sa première leçon.</p>
          )}
        </aside>
      </div>
    </main>
  );
}
