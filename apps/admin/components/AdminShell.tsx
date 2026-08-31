"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SessionProvider, useSession } from "./Session";
function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useSession();
  const pathname = usePathname();
  const login = pathname === "/connexion";
  return (
    <>
      <header className="nav">
        <a className="skip-link" href="#main-content">
          Aller au contenu
        </a>
        <div className="shell nav-inner">
          <Link className="brand" href="/">
            <span className="brand-mark">//</span>devschool<span className="brand-dot">.</span>
            <span className="tag">Les coulisses</span>
          </Link>
          {user && (
            <nav className="nav-links">
              <Link href="/">Tableau de bord</Link>
              <Link href="/formations">Formations</Link>
              <Link href="/commandes">Commandes</Link>
              <button className="btn ghost" onClick={() => void logout()}>
                Déconnexion
              </button>
            </nav>
          )}
        </div>
      </header>
      {login ? (
        children
      ) : loading ? (
        <main id="main-content" className="shell loading">
          Ouverture des coulisses…
        </main>
      ) : !user ? (
        <main id="main-content" className="shell section">
          <h1>Bienvenue en coulisses.</h1>
          <p className="muted">
            Connectez-vous avec un compte administrateur pour piloter les parcours.
          </p>
          <Link className="btn orange" href="/connexion">
            Me connecter{" "}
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
        </main>
      ) : user.role !== "admin" ? (
        <main id="main-content" className="shell section">
          <h1>Accès réservé à l’équipe.</h1>
          <p>Ce compte ne dispose pas du rôle administrateur.</p>
          <button className="btn" onClick={() => void logout()}>
            Changer de compte
          </button>
        </main>
      ) : (
        children
      )}
    </>
  );
}
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Shell>{children}</Shell>
    </SessionProvider>
  );
}
