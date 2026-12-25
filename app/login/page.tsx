import { signIn } from "./actions";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

const errorMessages: Record<string, string> = {
  missing: "Enter your workspace email and password.",
  invalid: "Email or password is incorrect.",
  confirmation: "Confirm your email address before signing in. Check your inbox for the confirmation link.",
  "rate-limit": "There have been too many sign-in attempts. Wait a moment and try again.",
  unavailable: "Sign-in is temporarily unavailable. Please try again shortly.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const errorMessage = params.error
    ? errorMessages[params.error] ?? "Sign-in could not be completed."
    : null;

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

      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-card-heading">
          <p className="auth-card-kicker">WORKSPACE ACCESS</p>
          <h2 id="login-title">Welcome back</h2>
          <p>Sign in with the email and password from your workspace invitation.</p>
        </div>

        {errorMessage ? (
          <p className="auth-error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <form action={signIn} className="auth-form">
          <div className="auth-field">
            <label htmlFor="email">Work email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          <button className="auth-submit" type="submit">
            Sign in to workspace
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="auth-help">
          Access is invitation-only. Contact your workspace administrator if you need an account.
        </p>
      </section>
    </main>
  );
}
