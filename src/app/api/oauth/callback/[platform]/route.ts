import { NextRequest, NextResponse } from "next/server";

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

function getTokenUrl(platform: string): string {
  const urls: Record<string, string> = {
    youtube: "https://oauth2.googleapis.com/token",
    tiktok: "https://open-api.tiktok.com/oauth/access_token/",
    instagram: "https://api.instagram.com/oauth/access_token",
    x: "https://api.twitter.com/2/oauth2/token",
  };
  return urls[platform] || "";
}

async function getUserInfo(
  platform: string,
  accessToken: string
): Promise<{ id: string; username: string; name: string; bio?: string; profile_url: string; avatar_url: string }> {
  try {
    switch (platform) {
      case "youtube": {
        const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo?alt=json", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const data = await res.json();
        return {
          id: data.id,
          username: data.email?.split("@")[0] || `user_${data.id}`,
          name: data.name || "YouTube User",
          profile_url: `https://youtube.com/channel/${data.id}`,
          avatar_url: data.picture || "",
        };
      }
      case "instagram": {
        const res = await fetch(
          `https://graph.instagram.com/me?fields=id,username,name,profile_picture_url&access_token=${accessToken}`
        );
        const data = await res.json();
        return {
          id: data.id,
          username: data.username,
          name: data.name || data.username,
          profile_url: `https://instagram.com/${data.username}`,
          avatar_url: data.profile_picture_url || "",
        };
      }
      case "x": {
        const res = await fetch(
          "https://api.twitter.com/2/users/me?user.fields=profile_image_url,name,username",
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const data = await res.json();
        return {
          id: data.data?.id,
          username: data.data?.username,
          name: data.data?.name,
          profile_url: `https://twitter.com/${data.data?.username}`,
          avatar_url: data.data?.profile_image_url || "",
        };
      }
      case "tiktok": {
        // TikTok requires different handling
        return {
          id: `tiktok_${Date.now()}`,
          username: "tiktok_user",
          name: "TikTok User",
          profile_url: "https://tiktok.com",
          avatar_url: "",
        };
      }
      default:
        return {
          id: `user_${Date.now()}`,
          username: "user",
          name: "Connected User",
          profile_url: "#",
          avatar_url: "",
        };
    }
  } catch (error) {
    console.error("Error fetching user info:", error);
    return {
      id: `user_${Date.now()}`,
      username: "user",
      name: "Connected User",
      profile_url: "#",
      avatar_url: "",
    };
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const searchParams = request.nextUrl.searchParams;

  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const state = searchParams.get("state");

  // Handle OAuth errors
  if (error) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return NextResponse.redirect(
      `${appUrl}/?oauth_error=${encodeURIComponent(errorDescription || error)}&platform=${platform}`
    );
  }

  // Validate platform
  if (!["youtube", "tiktok", "instagram", "x"].includes(platform)) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  // Need authorization code
  if (!code) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return NextResponse.redirect(`${appUrl}/?oauth_error=${encodeURIComponent("No authorization code")}&platform=${platform}`);
  }

  const clientId = getClientId(platform);
  const clientSecret = getClientSecret(platform);
  const redirectUri = getRedirectUri(platform);

  if (!clientId || !clientSecret) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return NextResponse.redirect(
      `${appUrl}/?oauth_error=${encodeURIComponent("OAuth not configured for this platform")}&platform=${platform}`
    );
  }

  try {
    // Exchange code for tokens
    const tokenUrl = getTokenUrl(platform);

    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });

    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: tokenParams.toString(),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      console.error("Token exchange failed:", tokenData);
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      return NextResponse.redirect(
        `${appUrl}/?oauth_error=${encodeURIComponent(tokenData.error_description || "Token exchange failed")}&platform=${platform}`
      );
    }

    // Get user info
    const userInfo = await getUserInfo(platform, tokenData.access_token);

    // Build connection object
    const connection = {
      platform,
      connected: true,
      account_id: userInfo.id,
      account_name: userInfo.username,
      display_name: userInfo.name,
      bio: userInfo.bio || "",
      profile_url: userInfo.profile_url,
      avatar_url: userInfo.avatar_url,
      connected_at: new Date().toISOString(),
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      token_expires_at: new Date(
        Date.now() + (tokenData.expires_in || 3600) * 1000
      ).toISOString(),
    };

    // Redirect to frontend with connection data
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const connectionEncoded = encodeURIComponent(JSON.stringify(connection));

    return NextResponse.redirect(`${appUrl}/?oauth_success=true&platform=${platform}&connection=${connectionEncoded}`);
  } catch (error) {
    console.error("OAuth callback error:", error);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return NextResponse.redirect(
      `${appUrl}/?oauth_error=${encodeURIComponent("Failed to complete OAuth")}&platform=${platform}`
    );
  }
}
