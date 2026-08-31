import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main-content" className="shell section">
      <span className="eyebrow">404 / Une piste à reprendre</span>
      <h1>Ce chemin reste à inventer.</h1>
      <p className="muted">La page demandée n’existe pas. Retrouvez votre point de départ.</p>
      <Link className="btn orange" href="/">
        Revenir à l’accueil{" "}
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
  );
}
