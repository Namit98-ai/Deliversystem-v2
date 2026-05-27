# Vercel Deployment Guide

This guide walks you through deploying the DeliverNP application to Vercel.

## Prerequisites

- GitHub account with the repository pushed
- Vercel account (https://vercel.com)
- Supabase project with database configured
- Environment variables ready

## Step 1: Push Code to GitHub

1. Ensure all changes are committed:
   ```bash
   git add .
   git commit -m "Initial commit - DeliverNP v2"
   git push origin main
   ```

2. Verify your repository is on GitHub

## Step 2: Connect Vercel to GitHub

1. Go to [vercel.com](https://vercel.com)
2. Click **New Project**
3. Click **Import Git Repository**
4. Search for your repository name
5. Click **Import**

## Step 3: Configure Project Settings

### Framework & Build Settings

Vercel should auto-detect:
- **Framework Preset**: Vite
- **Build Command**: `pnpm build`
- **Output Directory**: `dist`
- **Install Command**: `pnpm install`

If not auto-detected, set them manually.

### Environment Variables

1. Scroll to **Environment Variables**
2. Add the following variables:

   | Key | Value | Notes |
   |-----|-------|-------|
   | `VITE_SUPABASE_URL` | `https://your-project.supabase.co` | From Supabase Settings → API |
   | `VITE_SUPABASE_ANON_KEY` | `your-anon-key-here` | From Supabase Settings → API |

3. Make sure to select **Production** environment for each variable
4. Click **Save**

## Step 4: Deploy

1. Click **Deploy**
2. Wait for the build to complete (usually 2-5 minutes)
3. Once complete, you'll see a success message with your domain

Your app is now live at: `https://your-project.vercel.app`

## Step 5: Verify Deployment

1. Visit your Vercel domain
2. You should see the DeliverNP login page
3. Try logging in with your super admin credentials

### If login fails:

1. Check browser console for errors (F12 → Console)
2. Verify environment variables are set in Vercel
3. Check Supabase CORS settings include your Vercel domain

## Step 6: Configure Supabase CORS

1. Go to your Supabase project dashboard
2. Navigate to **Settings → API**
3. Scroll to **CORS Configuration**
4. Add your Vercel domain: `https://your-project.vercel.app`
5. Click **Save**

## Step 7: Set Up Custom Domain (Optional)

1. In Vercel project settings, go to **Domains**
2. Click **Add Domain**
3. Enter your custom domain
4. Follow DNS configuration instructions
5. Wait for DNS to propagate (usually 24 hours)

## Troubleshooting Deployment

### Build Fails with "Cannot find module"

**Solution:**
1. Clear cache in Vercel: Project Settings → Advanced → Deployment Protection
2. Redeploy: Click **Redeploy** on the latest deployment

### "Environment variables not found" error

**Solution:**
1. Verify variables are set in Vercel project settings
2. Make sure they're set for **Production** environment
3. Redeploy after adding variables

### Login page shows but login fails

**Solution:**
1. Check browser console for specific error
2. Verify Supabase URL and Anon Key are correct
3. Verify CORS is configured in Supabase
4. Check that user exists in Supabase Auth

### "Cannot reach Supabase" error

**Solution:**
1. Verify `VITE_SUPABASE_URL` is correct (should start with `https://`)
2. Check Supabase project status (not paused)
3. Verify CORS settings in Supabase include your Vercel domain
4. Check network tab in browser dev tools for actual error

### Blank page or "Loading..." forever

**Solution:**
1. Check browser console for JavaScript errors
2. Verify all environment variables are set
3. Check that Supabase database is accessible
4. Try hard refresh (Ctrl+Shift+R or Cmd+Shift+R)

## Monitoring Deployment

### View Logs

1. In Vercel project, go to **Deployments**
2. Click the deployment you want to inspect
3. Click **Logs** tab to see build and runtime logs

### View Analytics

1. Go to **Analytics** tab
2. Monitor page views, response times, and errors

### Set Up Error Tracking

1. Go to **Settings → Integrations**
2. Connect error tracking service (Sentry, etc.)

## Continuous Deployment

Vercel automatically deploys when you push to GitHub:

1. Make changes locally
2. Commit and push to GitHub
3. Vercel automatically builds and deploys
4. Check deployment status in Vercel dashboard

### Disable Auto-Deploy (Not Recommended)

1. Go to **Settings → Git**
2. Toggle **Deploy on Push** to OFF

## Rollback to Previous Deployment

1. Go to **Deployments** in Vercel
2. Find the previous working deployment
3. Click the three dots menu
4. Click **Promote to Production**

## Performance Optimization

### Enable Caching

1. Go to **Settings → Caching**
2. Configure cache headers for static assets

### Monitor Performance

1. Go to **Analytics**
2. Check Web Vitals and performance metrics

## Security

### Protect Sensitive Routes

1. Go to **Settings → Deployment Protection**
2. Enable protection for preview deployments
3. Add authorized users

### Environment Variable Security

- Never commit `.env.local` to GitHub
- Always use Vercel's environment variable management
- Rotate keys periodically

## Updating the Application

When you make code changes:

1. Update code locally
2. Test with `pnpm dev`
3. Commit and push to GitHub:
   ```bash
   git add .
   git commit -m "Description of changes"
   git push origin main
   ```
4. Vercel automatically deploys
5. Monitor deployment in Vercel dashboard

## Scaling

### Database Scaling

If you need more database resources:

1. Go to Supabase project settings
2. Upgrade your plan
3. No code changes needed

### Application Scaling

Vercel automatically scales your application based on traffic.

For high-traffic scenarios:
1. Consider upgrading Vercel plan
2. Enable caching
3. Optimize database queries

## Backup & Recovery

### Supabase Backups

1. Go to Supabase → **Settings → Backups**
2. Backups are automatic
3. You can restore from any backup

### Code Backup

Your code is backed up on GitHub. To recover:

1. Clone from GitHub
2. Deploy to Vercel again

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Build fails | Clear cache and redeploy |
| Login fails | Check env vars and CORS |
| Blank page | Check browser console, verify env vars |
| Slow performance | Enable caching, check database queries |
| Database errors | Verify Supabase status and RLS policies |

## Support

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Support](https://vercel.com/support)
- [Supabase Documentation](https://supabase.com/docs)

---

**Need help?** Check the main README.md for general setup instructions.
