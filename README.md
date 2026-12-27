# FRWhatsApp

Responsive messaging workspace for the WhatsApp account connected through GREEN-API. This is a client application for one linked WhatsApp instance, not a separate WhatsApp network.

## Stack
- Next.js App Router / TypeScript
- Supabase Auth, Postgres, RLS and Realtime
- GREEN-API server-side integration
- Installable PWA shell for Android browsers

## Environment
Copy `.env.example` to `.env.local` and configure:
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only; never NEXT_PUBLIC)
- `GREEN_API_URL`, `GREEN_MEDIA_URL`, `GREEN_API_INSTANCE_ID`, `GREEN_API_TOKEN`
- `GREEN_WEBHOOK_BEARER_TOKEN`

Rotate the GREEN-API token previously shared in chat before use. Never commit credentials.

## Database and authentication
Apply `supabase/migrations/202612250001_initial_schema.sql` to a dedicated active Supabase project. Configure Supabase Auth email confirmation and allow `https://YOUR_DOMAIN/auth/confirm` as a redirect URL. Promote the first admin in the SQL editor after registration:
```sql
update public.profiles set role='admin'
where id=(select id from auth.users where email='ADMIN_EMAIL');
```
All public tables have RLS enabled. Agents can read workspace messages; provider writes use the server-only service role.

## GREEN-API webhook
Set webhook URL to `https://YOUR_DOMAIN/api/green/webhook`, set webhook token to `Bearer YOUR_GREEN_WEBHOOK_BEARER_TOKEN`, and enable incoming/outgoing/API-outgoing/status notifications. GREEN-API SetSettings reboots the instance and settings may take several minutes to apply.

## Local development
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## API
- `GET /api/green/state` — provider instance state (authenticated).
- `GET /api/green/settings` — provider settings (authenticated).
- `GET /api/green/chats` — sync chat list (authenticated).
- `POST /api/green/history` — sync one chat history (authenticated).
- `GET /api/green/messages?chatId=...` — read stored messages (authenticated).
- `GET /api/green/contacts` — synchronize the provider contact list (authenticated).
- `POST /api/admin/invite` — invitation-only user provisioning for administrators.
- `POST /api/green/send` — send text (authenticated).
- `POST /api/green/files` — upload and send one file (multipart; max 100 MB).
- `GET /api/green/account` — read linked WhatsApp account profile and state.
- `POST /api/green/profile-picture` — set account avatar using JPEG.
- `POST /api/green/status` — upload an image or MP4 video to GREEN-API storage, then publish it as a media status (multipart; max 100 MB).
- `POST /api/green/notifications/pull` — receive one queued notification, process it, then acknowledge/delete it.
- `POST /api/green/webhook` — bearer-token protected provider webhook.

## Workspace interface
The responsive workspace includes conversation search and unread/group filters, live message updates, contact synchronization, file sending, media status publishing, linked-account details, profile-photo updates, and administrator invitations. The UI only displays live records returned by the authenticated APIs; it does not seed demo conversations or placeholder contacts.

## Release blockers
This repository has not yet been built or deployed in a live environment. Database schema must be applied, Supabase and GREEN-API credentials configured, webhook URL registered, and real account tests passed. Media status publishing requires GREEN-API beta status-method access. Status media should use a vertical 9:16 image; MP4 videos longer than one minute are cut to one minute by GREEN-API. An empty participants list publishes to all contacts; recipients generally need to have the sender's number saved to see the status. Rich media preview, voice playback, push notifications, group management, advanced receipts, account administration UI, rate limiting, CSRF/origin controls, operational monitoring, backups, Android native packaging and store signing remain to be completed and tested. The PWA manifest makes the web app installable in supported Android browsers; it is not a native Android APK.
