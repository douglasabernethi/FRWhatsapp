# FRWhatsApp

FRWhatsApp is an Android-first, web-capable messaging client interface backed by a private server integration with GREEN-API. It connects to the WhatsApp account configured in the GREEN-API instance; it is not a separate WhatsApp network and does not create independent WhatsApp accounts.

## Current implementation

- Next.js application foundation and responsive dark interface.
- Server-only GREEN-API client.
- Server routes for instance state, settings, and text-message sending.
- Environment-variable template and secret-handling guidance.

The interface must not fabricate conversations, contacts, message receipts, connection states, or successful sends. Features not implemented or not supported by the configured GREEN-API instance must remain unavailable rather than being simulated.

## Requirements

- Node.js 20.9 or newer
- A GREEN-API instance connected to the WhatsApp account you intend to use

## Local setup

1. Clone this repository.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Fill in the GREEN-API values on the server only:
   - `GREEN_API_URL`
   - `GREEN_MEDIA_URL`
   - `GREEN_API_INSTANCE_ID`
   - `GREEN_API_TOKEN`
5. Start the development server with `npm run dev`.

Open http://localhost:3000.

## Security

- Never commit `.env.local`, access tokens, QR payloads, or session secrets.
- Never prefix GREEN-API secrets with `NEXT_PUBLIC_`.
- The GREEN-API token previously shared in a chat should be rotated before use.
- Use HTTPS in production.
- Restrict access to the application before enabling message-sending endpoints for multiple users. The initial scaffold does not yet implement production user authentication or authorization.
- Add rate limiting, audit logging, CSRF/origin protections, and per-user authorization before public deployment.

## API routes

- `GET /api/green/state` — instance connection state.
- `GET /api/green/settings` — instance settings.
- `POST /api/green/send` — send a text message. JSON body: `{ "chatId": "2348012345678@c.us", "message": "Hello" }`.

These routes call GREEN-API from the server. They return provider errors rather than claiming success when a provider request fails.

## Roadmap

1. Authentication and account access control.
2. Real conversation/contact synchronization using GREEN-API receive notifications and history capabilities.
3. Message composer, delivery/read status, media handling, and push notifications where supported.
4. Persistent application database and Android packaging.
5. Automated integration tests against a dedicated test instance.

## License

All rights reserved unless a license is added by the repository owner.
