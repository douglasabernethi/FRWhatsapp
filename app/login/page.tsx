import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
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
  "reset-link": "That sign-in link is invalid or expired. Request a new one to continue.",
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const errorMessage = params.error
    ? errorMessages[params.error] ?? "Sign-in could not be completed."
    : null;

  return (
    <AuthShell>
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

      <div className="auth-card-footer">
        <Link className="auth-link" href="/login/reset">
          Forgot your password?
        </Link>
        <p>Access is invitation-only. Contact your workspace administrator if you need an account.</p>
      </div>
    </AuthShell>
  );
}
