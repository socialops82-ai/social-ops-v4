# SOCIAL OPS v4 - Go Live Setup Guide

This guide will help you configure real platform connections for your SOCIAL OPS v4 system.

## Quick Start

1. Copy `.env.example` to `.env.local` 
2. Register OAuth apps on each platform (instructions below)
3. Add your credentials to `.env.local`
4. Restart the development server

## Platform OAuth Setup

### YouTube (Google Cloud Console)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** → **Library**
4. Search for and enable:
   - YouTube Data API v3
   - YouTube Analytics API (optional)
5. Go to **APIs & Services** → **Credentials**
6. Click **Create Credentials** → **OAuth client ID**
7. Select **Web application**
8. Add authorized redirect URI:
   ```
   http://localhost:3000/api/oauth/callback/youtube
   ```
   (For production: `https://your-domain.com/api/oauth/callback/youtube`)
9. Copy the Client ID and Client Secret to your `.env.local`:
   ```
   YOUTUBE_CLIENT_ID="your-client-id"
   YOUTUBE_CLIENT_SECRET="your-client-secret"
   YOUTUBE_REDIRECT_URI="http://localhost:3000/api/oauth/callback/youtube"
   ```

### TikTok (TikTok for Developers)

1. Go to [TikTok for Developers](https://developers.tiktok.com/)
2. Click **Log in** and create a developer account
3. Click **Create App**
4. Fill in app details:
   - App name: SOCIAL OPS
   - App description: Multi-account social media management
   - Category: Business/Productivity
5. In app settings, add redirect URI:
   ```
   http://localhost:3000/api/oauth/callback/tiktok
   ```
6. Request permissions:
   - `user.info.basic` - Basic user information
   - `user.info.profile` - Profile information
   - `video.upload` - Upload videos
   - `video.list` - List user's videos
7. Copy the Client Key and Client Secret to your `.env.local`:
   ```
   TIKTOK_CLIENT_ID="your-client-key"
   TIKTOK_CLIENT_SECRET="your-client-secret"
   TIKTOK_REDIRECT_URI="http://localhost:3000/api/oauth/callback/tiktok"
   ```

### Instagram (Meta for Developers)

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Click **My Apps** → **Create App**
3. Select **Business** as app type
4. Fill in app details and create
5. In app dashboard, click **Add Products** and select:
   - **Instagram Graph API**
   - **Facebook Login** (required for Instagram)
6. Go to **Instagram Graph API** → **Settings**
7. Add redirect URI:
   ```
   http://localhost:3000/api/oauth/callback/instagram
   ```
8. Request permissions:
   - `instagram_basic` - Basic Instagram account info
   - `instagram_content_publish` - Publish content
   - `instagram_manage_comments` - Manage comments
9. Copy the App ID and App Secret to your `.env.local`:
   ```
   INSTAGRAM_CLIENT_ID="your-app-id"
   INSTAGRAM_CLIENT_SECRET="your-app-secret"
   INSTAGRAM_REDIRECT_URI="http://localhost:3000/api/oauth/callback/instagram"
   ```

### X / Twitter (Twitter Developer Portal)

1. Go to [Twitter Developer Portal](https://developer.twitter.com/en/portal/dashboard)
2. Click **Sign up** for a developer account
3. Apply for **Basic** access (free tier available)
4. Once approved, create a new **Project** and **App**
5. In app settings, go to **Settings** → **User authentication settings**
6. Enable **OAuth 2.0**
7. Set App type to **Web App, Automated App or Bot**
8. Add redirect URI:
   ```
   http://localhost:3000/api/oauth/callback/x
   ```
9. Add website URL: `http://localhost:3000`
10. Request OAuth 2.0 scopes:
    - `tweet.read` - Read tweets
    - `tweet.write` - Post tweets
    - `users.read` - Read user profile
    - `offline.access` - Refresh tokens
11. Copy the Client ID and Client Secret to your `.env.local`:
    ```
    X_CLIENT_ID="your-client-id"
    X_CLIENT_SECRET="your-client-secret"
    X_REDIRECT_URI="http://localhost:3000/api/oauth/callback/x"
    ```

## Production Deployment

When deploying to production:

1. **Update redirect URIs** on all platform developer consoles:
   - Change `http://localhost:3000` to your production domain
   - Example: `https://socialops.yourcompany.com/api/oauth/callback/youtube`

2. **Update environment variables** in your production environment:
   ```
   YOUTUBE_REDIRECT_URI="https://your-domain.com/api/oauth/callback/youtube"
   TIKTOK_REDIRECT_URI="https://your-domain.com/api/oauth/callback/tiktok"
   INSTAGRAM_REDIRECT_URI="https://your-domain.com/api/oauth/callback/instagram"
   X_REDIRECT_URI="https://your-domain.com/api/oauth/callback/x"
   ```

3. **Add a secure OAuth state secret**:
   ```
   OAUTH_STATE_SECRET="generate-a-32+-character-random-string"
   ```

4. **Enable HTTPS** - All OAuth providers require HTTPS in production

## Security Best Practices

1. **Never commit credentials** to version control
2. Use different OAuth apps for development and production
3. Rotate client secrets periodically
4. Monitor API usage in each platform's developer console
5. Review and revoke unused OAuth tokens

## Testing Your Setup

After configuring credentials:

1. Restart your development server: `bun run dev`
2. Go to **Settings** → **Platform Connections**
3. Click **Connect** on any configured platform
4. You'll be redirected to the platform's OAuth consent screen
5. Authorize the app and you'll be redirected back
6. The platform should show as "Connected" with your account details

## Troubleshooting

### "OAuth not configured" error
- Check that all required environment variables are set
- Restart the development server after updating `.env.local`

### "Redirect URI mismatch" error
- Ensure the redirect URI in your OAuth app settings exactly matches the one in your `.env.local`
- Watch for trailing slashes or http vs https differences

### "Invalid client" error
- Double-check your Client ID and Client Secret
- Ensure there are no extra spaces or quotes in your environment variables

### Platform-specific issues
- **YouTube**: Make sure YouTube Data API v3 is enabled
- **TikTok**: App must be in "Live" status (not "Staging")
- **Instagram**: Requires Business or Creator account
- **X**: Requires Basic tier or higher for OAuth 2.0
