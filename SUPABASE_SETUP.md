# Supabase Setup Guide

This guide walks you through setting up your Supabase project for the DeliverNP delivery management system.

## Prerequisites

- Supabase account (https://supabase.com)
- A Supabase project created
- Access to Supabase dashboard

## Step 1: Get Your API Keys

1. Go to your Supabase project dashboard
2. Navigate to **Settings → API**
3. Copy the following values:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Anon Public Key** → `VITE_SUPABASE_ANON_KEY`

4. Create a `.env.local` file in your project root:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

## Step 2: Set Up Database Schema

### Option A: Using SQL Editor (Recommended)

1. Go to your Supabase project dashboard
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy the entire contents of `supabase-schema.sql` from the project root
5. Paste it into the SQL editor
6. Click **Run** (or press Ctrl+Enter)
7. Wait for the query to complete successfully

### Option B: Using Database Migrations

If you prefer to use migrations:

1. Go to **Migrations** in the Supabase dashboard
2. Click **New Migration**
3. Name it `initial_schema`
4. Paste the contents of `supabase-schema.sql`
5. Click **Deploy**

## Step 3: Verify Tables Were Created

1. Go to **Table Editor** in the left sidebar
2. You should see these tables:
   - `profiles` - User profiles with roles
   - `orders` - Delivery orders
   - `parties` - Customer/party master list
   - `excel_imports` - Import history logs

3. Click on each table to verify columns are present

## Step 4: Enable Row Level Security (RLS)

The schema automatically enables RLS, but verify:

1. For each table (`profiles`, `orders`, `parties`, `excel_imports`):
   - Go to **Table Editor**
   - Click the table
   - Click **RLS** button at the top
   - Verify it shows **"RLS is ON"**

2. Verify policies are created:
   - Click **Policies** tab
   - You should see policies for each table

## Step 5: Set Up Authentication

### Enable Email Authentication

1. Go to **Authentication → Providers**
2. Click **Email**
3. Toggle **Enable Email Provider** to ON
4. Configure email settings:
   - **Confirm email**: Enabled (recommended)
   - **Secure email change**: Enabled (recommended)

### Configure Email Templates (Optional)

1. Go to **Authentication → Email Templates**
2. Customize confirmation, reset, and invitation emails as needed

## Step 6: Configure CORS (For Vercel Deployment)

1. Go to **Settings → API**
2. Scroll to **CORS Configuration**
3. Add your Vercel domain:
   - If using Vercel: Add `https://your-project.vercel.app`
   - For local development: `http://localhost:5173` is usually auto-added

4. Click **Save**

## Step 7: Create Initial Super Admin User

Since the app requires at least one super admin to bootstrap:

1. Go to **Authentication → Users**
2. Click **Add user**
3. Enter email and password
4. Click **Create user**
5. Note the user ID (UUID)

6. Go to **SQL Editor**
7. Run this query (replace USER_ID with the actual ID):
   ```sql
   UPDATE public.profiles 
   SET role = 'super_admin' 
   WHERE id = 'USER_ID_HERE';
   ```

8. You can now login with this account

## Step 8: Verify RLS Policies

The schema creates these RLS policies automatically:

### Profiles Table
- ✅ Authenticated users can read all profiles
- ✅ Users can update their own profile
- ✅ Admins can manage all profiles

### Orders Table
- ✅ Authenticated users can read all orders
- ✅ Only admins can create orders
- ✅ Admins, trackon couriers, and assigned delivery boys can update orders

### Parties Table
- ✅ Authenticated users can read all parties
- ✅ Only admins can create/update/delete parties

### Excel Imports Table
- ✅ Authenticated users can read import logs
- ✅ Only admins can create import logs

## Step 9: Test the Connection

1. Start your development server:
   ```bash
   pnpm dev
   ```

2. Go to `http://localhost:5173`

3. Try logging in with your super admin credentials

4. If login works, you're all set!

## Troubleshooting

### "Connection refused" or "Cannot reach Supabase"

- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- Check that `.env.local` file exists in project root
- Restart the dev server after adding `.env.local`

### "User not found" or "Invalid credentials"

- Verify the user exists in **Authentication → Users**
- Check that the user's email is confirmed (if email confirmation is enabled)

### "Permission denied" errors

- Verify RLS policies are enabled for the table
- Check that your user has the correct role in the `profiles` table
- Run: `SELECT * FROM public.profiles WHERE id = 'your-user-id';`

### "Relation does not exist" errors

- The schema wasn't applied successfully
- Go back to **Step 2** and re-run the SQL script
- Check for any error messages in the SQL editor

### Staff creation fails

- Verify email is unique (not already in auth.users)
- Check that you have admin or super admin role
- Verify the `profiles` table RLS policy allows inserts

### Orders not showing up

- Verify RLS is enabled on `orders` table
- Check that your user has the correct role
- Verify orders were created with your user ID in `created_by`

## Production Checklist

Before deploying to production:

- [ ] CORS is configured with your Vercel domain
- [ ] Email authentication is properly configured
- [ ] RLS is enabled on all tables
- [ ] At least one super admin user exists
- [ ] Environment variables are set in Vercel
- [ ] Database backups are enabled (Supabase → Settings → Backups)
- [ ] Row Level Security policies are tested
- [ ] Email templates are customized (optional)

## Database Backup

Supabase automatically backs up your database, but you can also:

1. Go to **Settings → Backups**
2. View backup history
3. Restore from a backup if needed

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Authentication](https://supabase.com/docs/guides/auth)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL Triggers](https://supabase.com/docs/guides/database/functions)

---

**Need help?** Check the main README.md for general setup instructions.
