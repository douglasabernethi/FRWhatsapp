import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { requestPasswordReset } from "../actions";

export const dynamic = "force-dynamic";

type ResetPageProps = {
  searchParams: Promise<{ error?: string; sent?: string }>;
};

const errorMessages: Record<string, string> = {
  missing: "Enter your workspace email address.",
  invalid: "Enter a valid email address.",
  "rate-limit": "Too many requests. Wait a few minutes before trying again.",
  "reset-link": "That reset link is invalid or expired. Request a new one to continue.",
  unavailable: "Password reset is temporarily unavailable. Please try again shortly.",
};

export default async function PasswordResetPage({ searchParams }: ResetPageProps) {
  const params = await searchParams;
  const errorMessage = params.error
    ? errorMessages[params.error] ?? "The reset link could not be sent. Please try again."
    : null;

  return (
    <AuthShell>
      <div className="auth-card-heading">
        <p className="auth-card-kicker">ACCOUNT RECOVERY</p>
        <h2 id="reset-title">Reset your password</h2>
        <p>We&apos;ll email a secure link to the address on your workspace account.</p>
      </div>

      {params.sent === "1" ? (
        <p className="auth-notice" role="status">
          If an account is associated with that address, a reset link will arrive shortly.
        </p>
      ) : null}

      {errorMessage ? (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      <form action={requestPasswordReset} className="auth-form">
        <div className="auth-field">
          <label htmlFor="email">Work email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </div>

        <button className="auth-submit" type="submit">
          Send reset link
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <div className="auth-card-footer">
        <Link className="auth-link" href="/login">
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
