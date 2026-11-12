import type { ReactNode } from "react";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const featureItems = [
  { icon: "layers", text: "Gestiona solicitudes" },
  { icon: "bolt", text: "Opera tus aplicaciones" },
  { icon: "shield", text: "Mantén tu infraestructura" },
];

function FeatureIcon({ name }: { name: string }) {
  if (name === "layers") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
      </svg>
    );
  }
  if (name === "bolt") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z M9 12l2 2 4-5" />
    </svg>
  );
}

export function AuthExperience({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-experience">
      <section className="auth-brand-panel" aria-label="Agencia Hero Studio">
        <div className="auth-brand-lockup">
          <span className="auth-brand-mark" aria-hidden="true">
            H<span>·</span>
          </span>
          <span className="auth-brand-name">
            AGENCIA HERO
            <small>STUDIO</small>
          </span>
        </div>

        <div className="auth-mascot-art" aria-hidden="true">
          <Image
            src="/images/agencia-hero-mascot-v2.png"
            alt=""
            width={420}
            height={680}
            priority
          />
        </div>

        <div className="auth-abstract-art" aria-hidden="true">
          <span className="auth-art-glow" />
          <span className="auth-art-orbit auth-art-orbit-one" />
          <span className="auth-art-orbit auth-art-orbit-two" />
          <span className="auth-art-orbit auth-art-orbit-three" />
          <span className="auth-art-node auth-art-node-one" />
          <span className="auth-art-node auth-art-node-two" />
          <span className="auth-art-node auth-art-node-three" />
        </div>

        <div className="auth-brand-copy">
          <p className="auth-brand-kicker">AGENCIA HERO · HERO CONTROL</p>
          <h2>
            La tecnología que
            <br />
            <span>conecta a tu equipo.</span>
          </h2>
          <p>Un solo espacio para gestionar el trabajo, las aplicaciones y la infraestructura.</p>
        </div>

        <ul className="auth-feature-list" aria-label="Funciones de la plataforma">
          {featureItems.map((feature) => (
            <li key={feature.text}>
              <span className="auth-feature-icon">
                <FeatureIcon name={feature.icon} />
              </span>
              <span>{feature.text}</span>
            </li>
          ))}
        </ul>
        <span className="auth-brand-footer">TECNOLOGÍA · EQUIPO · CONFIANZA</span>
      </section>

      <section className="auth-form-panel" aria-label="Acceso a Agencia Hero">
        <div className="auth-toolbar">
          <span className="auth-theme-label">Apariencia</span>
          <ThemeToggle />
        </div>
        <div className="auth-form-content">
          <div className="auth-secondary-lockup" aria-label="Agencia Hero Studio">
            <span className="auth-brand-mark" aria-hidden="true">
              H<span>·</span>
            </span>
            <span className="auth-brand-name">
              AGENCIA HERO
              <small>STUDIO</small>
            </span>
          </div>
          <h1>{title}</h1>
          <p className="auth-form-description">{description}</p>
          {children}
        </div>
        <p className="auth-legal-note">Acceso privado para cuentas autorizadas de Agencia Hero.</p>
      </section>
    </main>
  );
}
