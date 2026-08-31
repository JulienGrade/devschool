"use client";
import Link from "next/link";
import { useSession } from "./Session";
import { useCart } from "./Cart";
export function Header() {
  const { user, logout } = useSession();
  const { items } = useCart();
  return (
    <header className="nav">
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      <div className="shell nav-inner">
        <Link href="/" className="brand" aria-label="DevSchool accueil">
          <span className="brand-mark">//</span>devschool<span className="brand-dot">.</span>
        </Link>
        <nav className="nav-links" aria-label="Navigation principale">
          <Link href="/">Les formations</Link>
          {user && <Link href="/mes-formations">Mon atelier</Link>}
          {user && <Link href="/commandes">Mes commandes</Link>}
          <Link className="basket-link" href="/panier">
            Panier <span>{items.length}</span>
          </Link>
          {user ? (
            <button className="btn ghost" onClick={() => void logout()}>
              Déconnexion
            </button>
          ) : (
            <Link className="btn" href="/connexion">
              Se connecter
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
