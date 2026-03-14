# ReviewBoost

Turn every customer into a Google review in 30 seconds.

## Deploy

### Supabase
1. Create a project in Supabase.
2. Open SQL Editor and run [supabase-schema.sql](C:/Users/user/OneDrive/Desktop/Tech/Review%20System/reviewboost/supabase-schema.sql).
3. Copy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

### Vercel
1. Push this folder to GitHub or import it directly into Vercel.
2. Add the 3 environment variables above.
3. Deploy.

## PIN Recovery

When a business is created, the app generates a recovery code like `ABCD-EFGH`.
Save it immediately. Owners can use it on the dashboard login screen to reset their 4-digit PIN.

## Local development

1. Copy `.env.local.example` to `.env.local`.
2. Fill in your Supabase keys.
3. Run:

```bash
npm run dev
```

## Local Supabase

This repo includes `supabase/config.toml` initialized for local development.
It uses these custom ports to avoid conflicting with other local Supabase stacks:

- API: `54331`
- DB: `54332`
- Studio: `54333`
- Inbucket: `54334`
- Analytics: `54337`

The local schema is sourced from `supabase-schema.sql`.
