import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getApiUser } from "@/lib/auth";
import { updatePassword } from "../actions";

export const dynamic = "force-dynamic";

type UpdatePasswordPageProps = {
  searchParams: Promise<{ error?: string }>;
};

const errorMessages: Record<string, string> = {
  mismatch: "The passwords do not match.",
  invalid: "Choose a password that is at least 8 characters long.",
  rejected: "This password does not meet the account security requirements. Try a different one.",
  unavailable: "Your password could not be updated. Please try again shortly.",
};

export default async function UpdatePasswordPage({ searchParams }: UpdatePasswordPageProps) {
  const auth = await getApiUser();
  if (!auth) redirect("/login/reset?error=reset-link");

  const params = await searchParams;
  const errorMessage = params.error
    ? errorMessages[params.error] ?? "The password could not be updated. Please try again."
    : null;

  return (
    <AuthShell>
      <div className="auth-card-heading">
        <p className="auth-card-kicker">ACCOUNT RECOVERY</p>
        <h2 id="update-password-title">Choose a new password</h2>
        <p>Use at least 8 characters. You&apos;ll use it the next time you sign in.</p>
      </div>

      {errorMessage ? (
        <p className="auth-error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      <form action={updatePassword} className="auth-form">
        <div className="auth-field">
          <label htmlFor="password">New password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={4096}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={4096}
            required
          />
        </div>

        <button className="auth-submit" type="submit">
          Update password
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <div className="auth-card-footer">
        <Link className="auth-link" href="/login/reset">
          Request another reset link
        </Link>
      </div>
    </AuthShell>
  );
}
