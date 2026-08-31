"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, message } from "@/lib/api";
import { useSession } from "./Session";
export function AuthForm({
  register = false,
  admin = false,
}: {
  register?: boolean;
  admin?: boolean;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const { refresh } = useSession();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      await api(`/auth/${register ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify({
          name: f.get("name"),
          email: f.get("email"),
          password: f.get("password"),
        }),
      });
      await refresh();
      router.push(admin ? "/" : "/mes-formations");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" className="shell">
      <section className="panel form-panel">
        <span className="eyebrow">
          {admin ? "Les coulisses de DevSchool" : "Votre prochain chapitre"}
        </span>
        <h1>{register ? "Entrez dans l’atelier." : "Content de vous revoir."}</h1>
        <p className="muted">
          {register
            ? "Un compte pour apprendre, pratiquer et construire."
            : "Retrouvez vos formations et reprenez votre élan."}
        </p>
        <form onSubmit={submit}>
          {register && (
            <div className="field">
              <label htmlFor="name">Votre prénom et nom</label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </div>
          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 12 : 1}
              maxLength={128}
            />
            {register && (
              <p className="small muted">
                12 caractères minimum, avec des lettres et des chiffres.
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="notice error">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn" type="submit">
            {busy ? "Un instant…" : register ? "Créer mon compte" : "Ouvrir mon espace"}
          </button>
        </form>
        {!admin && (
          <p className="small" style={{ marginTop: 22 }}>
            {register ? "Déjà dans l’atelier ? " : "Première visite ? "}
            <Link className="text-link" href={register ? "/connexion" : "/inscription"}>
              {register ? "Se connecter" : "Créer un compte"}
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
