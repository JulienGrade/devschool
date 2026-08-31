"use client";
import Link from "next/link";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">Une pause dans l’atelier</span>
      <h1>On reprend le fil ?</h1>
      <p className="muted">
        Cette page a rencontré une erreur. Votre travail déjà enregistré est conservé.
      </p>
      <div className="stack">
        <button className="btn orange" onClick={reset}>
          Réessayer
        </button>
        <Link className="btn secondary" href="/">
          Revenir à l’accueil
        </Link>
      </div>
    </main>
  );
}
