import { NextRequest, NextResponse } from "next/server";
import {
  buildAuthorizationUrl,
  getPlatformConnectionStatus,
  type OAuthPlatform,
} from "@/lib/oauth-config";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { platform } = body as { platform: string };

    // Validate platform
    if (!["youtube", "tiktok", "instagram", "x"].includes(platform)) {
      return NextResponse.json(
        { error: "Invalid platform. Supported: youtube, tiktok, instagram, x" },
        { status: 400 }
      );
    }

    const oauthPlatform = platform as OAuthPlatform;

    // Check if OAuth is configured for this platform
    const status = getPlatformConnectionStatus(oauthPlatform);

    if (!status.isConfigured) {
      return NextResponse.json({
        success: false,
        error: `${platform} OAuth is not configured`,
        missingCredentials: status.missingCredentials,
        setupInstructions: getSetupInstructions(oauthPlatform),
        envTemplate: `
# Add these to your .env.local file:
${status.missingCredentials.map((c) => `${c}="your-value-here"`).join("\n")}
        `.trim(),
      });
    }

    // Generate state for CSRF protection
    const state = generateOAuthState();

    // Build authorization URL
    const authUrl = buildAuthorizationUrl(oauthPlatform, state);

    if (!authUrl) {
      return NextResponse.json({
        success: false,
        error: "Failed to build authorization URL",
      });
    }

    return NextResponse.json({
      success: true,
      auth_url: authUrl,
      state,
      platform,
      message: `Redirect user to auth_url to authorize ${platform} connection`,
    });
  } catch (error) {
    console.error("OAuth connect error:", error);
    return NextResponse.json(
      { error: "Failed to initiate OAuth flow" },
      { status: 500 }
    );
  }
}

function generateOAuthState(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getSetupInstructions(platform: OAuthPlatform): string {
  const instructions: Record<OAuthPlatform, string> = {
    youtube: `
1. Go to Google Cloud Console: https://console.cloud.google.com/
2. Create a new project or select existing
3. Enable YouTube Data API v3
4. Go to "Credentials" → "Create Credentials" → "OAuth client ID"
5. Application type: Web application
6. Add authorized redirect URI: http://localhost:3000/api/oauth/callback/youtube
7. Copy Client ID and Client Secret to your .env.local file
    `.trim(),
    tiktok: `
1. Go to TikTok for Developers: https://developers.tiktok.com/
2. Create a new app
3. In app settings, add redirect URI: http://localhost:3000/api/oauth/callback/tiktok
4. Request permissions: user.info.basic, user.info.profile, video.upload
5. Copy Client Key and Client Secret to your .env.local file
    `.trim(),
    instagram: `
1. Go to Meta for Developers: https://developers.facebook.com/
2. Create a new Facebook App
3. Add "Instagram Graph API" product
4. In app settings, add redirect URI: http://localhost:3000/api/oauth/callback/instagram
5. Request permissions: instagram_basic, instagram_content_publish
6. Copy App ID and App Secret to your .env.local file
    `.trim(),
    x: `
1. Go to Twitter Developer Portal: https://developer.twitter.com/en/portal/dashboard
2. Create a new project and app
3. Enable OAuth 2.0 in app settings
4. Add redirect URI: http://localhost:3000/api/oauth/callback/x
5. Request scopes: tweet.read, tweet.write, users.read, offline.access
6. Copy Client ID and Client Secret to your .env.local file
    `.trim(),
  };

  return instructions[platform];
}

// GET endpoint to check OAuth status for all platforms
export async function GET() {
  const platforms: OAuthPlatform[] = ["youtube", "tiktok", "instagram", "x"];

  const status = platforms.map((platform) => ({
    platform,
    ...getPlatformConnectionStatus(platform),
  }));

  return NextResponse.json({
    platforms: status,
    allConfigured: status.every((p) => p.isConfigured),
    setupGuide: `
# OAuth Setup Guide

1. Copy .env.example to .env.local
2. Register OAuth apps on each platform (see individual instructions)
3. Add your client IDs and secrets to .env.local
4. Restart the development server

## Required Environment Variables

### YouTube
- YOUTUBE_CLIENT_ID
- YOUTUBE_CLIENT_SECRET
- YOUTUBE_REDIRECT_URI

### TikTok
- TIKTOK_CLIENT_ID
- TIKTOK_CLIENT_SECRET
- TIKTOK_REDIRECT_URI

### Instagram
- INSTAGRAM_CLIENT_ID
- INSTAGRAM_CLIENT_SECRET
- INSTAGRAM_REDIRECT_URI

### X (Twitter)
- X_CLIENT_ID
- X_CLIENT_SECRET
- X_REDIRECT_URI
    `.trim(),
  });
}
