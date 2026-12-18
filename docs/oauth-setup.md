# KINGDOM HOST OAuth Setup

Auth.js Google and GitHub providers are configured in `auth.ts`.

## Callback URLs
Use your deployed site's base URL, then add these exact callback paths in each OAuth provider console:

- Google: `https://kingdom-host.vercel.app/api/auth/callback/google`
- GitHub: `https://kingdom-host.vercel.app/api/auth/callback/github`

If Vercel's production domain differs, replace `kingdom-host.vercel.app` with the actual production domain.

## Vercel Environment Variables
Add these in Vercel → Project → Settings → Environment Variables (Production and Preview as needed):

- `AUTH_SECRET`: a long random secret generated privately
- `AUTH_GOOGLE_ID`: Google OAuth client ID
- `AUTH_GOOGLE_SECRET`: Google OAuth client secret
- `AUTH_GITHUB_ID`: GitHub OAuth client ID
- `AUTH_GITHUB_SECRET`: GitHub OAuth client secret

Never commit real client secrets to GitHub or share them in chat. After setting variables, redeploy the project.

## Important
Google/GitHub sign-in needs provider apps and correct callback URLs before it can work. Email/password registration and a user database are not implemented yet. Do not enter real passwords into the current preview forms.
