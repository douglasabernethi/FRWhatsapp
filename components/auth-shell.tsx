import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="auth-shell">
      <section className="auth-intro" aria-labelledby="auth-intro-title">
        <div className="auth-brand">
          <span className="auth-logo" role="img" aria-label="FRWhatsApp app icon" />
          <div>
            <p className="auth-wordmark">FRWhatsApp</p>
            <p className="auth-brand-note">PRIVATE MESSAGING WORKSPACE</p>
          </div>
        </div>

        <div className="auth-intro-copy">
          <p className="auth-overline">YOUR CONVERSATIONS, CONNECTED</p>
          <h1 id="auth-intro-title">One place for the conversations that move work forward.</h1>
          <p className="auth-intro-description">
            Secure access to your connected WhatsApp workspace.
          </p>
        </div>

        <p className="auth-footnote">
          <span className="auth-status-dot" aria-hidden="true" />
          Private workspace <span aria-hidden="true">·</span> Invitation only
        </p>
      </section>

      <section className="auth-card" aria-label="Account access">
        {children}
      </section>
    </main>
  );
}
