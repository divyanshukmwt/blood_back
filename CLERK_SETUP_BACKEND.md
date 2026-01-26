Clerk Backend Notes

1. Add clerk secret and frontend API to `Blood_hub_Backend/.env`:

CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_FRONTEND_API=your_clerk_frontend_api

2. Install Clerk server SDK or use Clerk's REST APIs to verify tokens.

Example (verify token):
- Use Clerk's SDK or make a request to Clerk to verify the session token from the frontend.

See https://clerk.com/docs for backend verification examples.
