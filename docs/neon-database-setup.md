# Neon PostgreSQL setup for KINGDOM HOST

1. In Vercel, set the Neon connection string as the secret environment variable `DATABASE_URL` for Production. Set Preview/Development only if you intend to use the same database there.
2. Prisma schema: `prisma/schema.prisma`. It contains Auth.js User, Account, Session, and VerificationToken tables.
3. From a trusted development environment with Node.js installed, run:
   ```bash
   npm install
   npx prisma db push
   ```
   This creates or updates tables from the schema. Review it before running against an existing database.
4. Deploy the app. The build runs `prisma generate` before `next build`.

Never commit your Neon connection string or share it in chat. Use Vercel Environment Variables for production secrets.

This adds database-backed OAuth user/account/session persistence. It does not yet add email/password login, user dashboard data, deployment records, bot runtime hosting, or one-slot enforcement.
