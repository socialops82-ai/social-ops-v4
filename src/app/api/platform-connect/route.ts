import { NextRequest, NextResponse } from "next/server";

// OAuth configurations for each platform
const OAUTH_CONFIGS = {
  youtube: {
    name: "YouTube",
    authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    scopes: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube",
      "https://www.googleapis.com/auth/userinfo.profile",
    ],
    additionalParams: { access_type: "offline", prompt: "consent" },
  },
  tiktok: {
    name: "TikTok",
    authUrl: "https://www.tiktok.com/v2/oauth/authorize/",
    scopes: ["user.info.basic", "user.info.profile", "video.upload", "video.list"],
    additionalParams: {},
  },
  instagram: {
    name: "Instagram",
    authUrl: "https://api.instagram.com/oauth/authorize",
    scopes: ["user_profile", "user_media"],
    additionalParams: {},
  },
  x: {
    name: "X (Twitter)",
    authUrl: "https://twitter.com/i/oauth2/authorize",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    additionalParams: {},
  },
};

function getClientId(platform: string): string | undefined {
  return process.env[`${platform.toUpperCase()}_CLIENT_ID`];
}

function getClientSecret(platform: string): string | undefined {
  return process.env[`${platform.toUpperCase()}_CLIENT_SECRET`];
}

function getRedirectUri(platform: string): string {
  const configured = process.env[`${platform.toUpperCase()}_REDIRECT_URI`];
  if (configured) return configured;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${appUrl}/api/oauth/callback/${platform}`;
}

function hasOAuthConfig(platform: string): boolean {
  return !!(getClientId(platform) && getClientSecret(platform));
}

function getSetupUrl(platform: string): string {
  const urls: Record<string, string> = {
    youtube: "https://console.cloud.google.com/apis/credentials",
    tiktok: "https://developers.tiktok.com/apps",
    instagram: "https://developers.facebook.com/apps",
    x: "https://developer.twitter.com/en/portal/dashboard",
  };
  return urls[platform] || "#";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { platform, action } = body;

    // Validate platform
    const validPlatforms = ["youtube", "tiktok", "instagram", "x"];
    if (!validPlatforms.includes(platform)) {
      return NextResponse.json({ success: false, error: `Invalid platform: ${platform}` }, { status: 400 });
    }

    switch (action) {
      case "check_config": {
        const configured = hasOAuthConfig(platform);
        const redirectUri = getRedirectUri(platform);

        return NextResponse.json({
          success: true,
          platform,
          configured,
          redirectUri,
          setupUrl: getSetupUrl(platform),
        });
      }

      case "connect": {
        const config = OAUTH_CONFIGS[platform as keyof typeof OAUTH_CONFIGS];
        const clientId = getClientId(platform);
        const redirectUri = getRedirectUri(platform);

        if (!clientId) {
          return NextResponse.json({
            success: false,
            error: "OAuth not configured",
            platform,
            setupUrl: getSetupUrl(platform),
            redirectUri,
            requiredEnvVars: [
              `${platform.toUpperCase()}_CLIENT_ID`,
              `${platform.toUpperCase()}_CLIENT_SECRET`,
              `${platform.toUpperCase()}_REDIRECT_URI`,
            ],
          });
        }

        // Generate state for CSRF protection
        const stateToken = Math.random().toString(36).substring(2, 20);

        // Build authorization URL
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: config.scopes.join(" "),
          response_type: "code",
          state: stateToken,
        });

        // Add additional params
        Object.entries(config.additionalParams).forEach(([key, value]) => {
          params.set(key, value as string);
        });

        const authUrl = `${config.authUrl}?${params.toString()}`;

        return NextResponse.json({
          success: true,
          authUrl,
          state: stateToken,
          platform,
          redirectUri,
        });
      }

      case "disconnect": {
        return NextResponse.json({
          success: true,
          platform,
          message: "Account disconnected",
        });
      }

      default:
        return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Platform connect error:", error);
    return NextResponse.json({ success: false, error: "Request failed" }, { status: 500 });
  }
}

export async function GET() {
  const platforms = ["youtube", "tiktok", "instagram", "x"];

  const status = platforms.map((platform) => ({
    platform,
    name: OAUTH_CONFIGS[platform as keyof typeof OAUTH_CONFIGS].name,
    configured: hasOAuthConfig(platform),
    setupUrl: getSetupUrl(platform),
    redirectUri: getRedirectUri(platform),
  }));

  return NextResponse.json({
    platforms: status,
    note: "POST with { platform, action: 'connect' } to initiate OAuth flow",
  });
}
