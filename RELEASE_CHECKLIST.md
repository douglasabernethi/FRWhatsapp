# Production release checklist

- [ ] Apply the Supabase migration to a dedicated active project.
- [ ] Configure Auth email confirmation, invitation-only account provisioning, and redirect URLs.
- [ ] Configure Supabase URL, publishable key, and server-only service-role key as host secrets.
- [ ] Rotate the previously exposed GREEN-API token and configure the new token as a server-only secret.
- [ ] Deploy the app to a public HTTPS origin and configure GREEN-API webhook URL/token.
- [ ] Verify inbound messages, outbound messages, message statuses, duplicate webhook handling, and provider failures using the real linked account.
- [ ] Verify account invitations, agent/admin role enforcement, RLS policies, and audit events.
- [ ] Complete npm audit, build, typecheck, lint, and integration tests.
- [ ] Complete media/file transfer, push notifications, native Android packaging/signing, backup/restore and incident-response tests.
- [ ] Change the GitHub repository to private before adding any credentials or sensitive deployment configuration.
