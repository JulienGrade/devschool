import Link from "next/link";
export function Hero() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="live-dot" /> L’école des projets qui prennent vie
            </span>
            <h1>
              Du code.
              <br />
              Des idées.
              <br />
              <em>Du concret.</em>
            </h1>
            <p>
              Des formations pour comprendre ce que vous écrivez.
              <br />
              Et surtout, construire ce que vous imaginez.
            </p>
            <Link className="btn orange" href="#formations">
              Trouver mon prochain défi{" "}
              <span aria-hidden="true">
                <svg aria-hidden="true" className="arrow-icon" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 19 19 5M5 5h14v14"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </Link>
            <div className="hero-note">Moins de blabla. Plus de « ça fonctionne ! »</div>
          </div>
          <div className="workbench" aria-hidden="true">
            <div className="bench-sticker">
              Lancez-vous.
              <br />
              Le reste s’apprend.
            </div>
            <div className="code-window">
              <div className="code-title">
                <span>votre-prochain-projet.ts</span>
                <span>01</span>
              </div>
              <div className="code-dots">
                <i />
                <i />
                <i />
              </div>
              <div className="comment">// Les idées méritent du code.</div>
              <div>
                <span className="kw">const</span> vous = &#123;
              </div>
              <div>
                &nbsp; curiosité: <span className="str">"sans limite"</span>,
              </div>
              <div>
                &nbsp; méthode: <span className="str">"par la pratique"</span>,
              </div>
              <div>
                &nbsp; prochainProjet: <span className="str">"à vous de jouer"</span>
              </div>
              <div>&#125;;</div>
              <div className="code-result">&gt; Un nouveau possible se compile_</div>
            </div>
            <div className="bench-label">APPRENDRE. ESSAYER. RECOMMENCER.</div>
            <div className="bench-braces">&#123; &#125;</div>
          </div>
        </div>
      </section>
      <div className="ticker">
        <div className="shell">
          <span>La théorie a sa place.</span>
          <strong>La pratique a le dernier mot.</strong>
          <span className="ticker-star" aria-hidden="true">
            ✳
          </span>
          <span>Symfony / Next.js / SQL / DevOps</span>
        </div>
      </div>
    </>
  );
}
