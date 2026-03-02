// OAuth Configuration for all supported platforms
// This file contains all OAuth endpoints and required scopes

export type OAuthPlatform = "youtube" | "tiktok" | "instagram" | "x";

export interface OAuthConfig {
  platform: OAuthPlatform;
  name: string;
  authorizeUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scopes: string[];
  clientIdEnv: string;
  clientSecretEnv: string;
  redirectUriEnv: string;
  additionalParams?: Record<string, string>;
}

export const OAUTH_CONFIGS: Record<OAuthPlatform, OAuthConfig> = {
  youtube: {
    platform: "youtube",
    name: "YouTube",
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://www.googleapis.com/oauth2/v2/userinfo",
    scopes: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube",
      "https://www.googleapis.com/auth/userinfo.profile",
    ],
    clientIdEnv: "YOUTUBE_CLIENT_ID",
    clientSecretEnv: "YOUTUBE_CLIENT_SECRET",
    redirectUriEnv: "YOUTUBE_REDIRECT_URI",
    additionalParams: {
      access_type: "offline",
      prompt: "consent",
    },
  },
  tiktok: {
    platform: "tiktok",
    name: "TikTok",
    authorizeUrl: "https://www.tiktok.com/v2/oauth/authorize/",
    tokenUrl: "https://open-api.tiktok.com/oauth/access_token/",
    userInfoUrl: "https://open-api.tiktok.com/user/info/",
    scopes: ["user.info.basic", "user.info.profile", "video.upload", "video.list"],
    clientIdEnv: "TIKTOK_CLIENT_ID",
    clientSecretEnv: "TIKTOK_CLIENT_SECRET",
    redirectUriEnv: "TIKTOK_REDIRECT_URI",
  },
  instagram: {
    platform: "instagram",
    name: "Instagram",
    authorizeUrl: "https://api.instagram.com/oauth/authorize",
    tokenUrl: "https://api.instagram.com/oauth/access_token",
    userInfoUrl: "https://graph.instagram.com/me",
    scopes: ["user_profile", "user_media", "instagram_basic", "instagram_content_publish"],
    clientIdEnv: "INSTAGRAM_CLIENT_ID",
    clientSecretEnv: "INSTAGRAM_CLIENT_SECRET",
    redirectUriEnv: "INSTAGRAM_REDIRECT_URI",
  },
  x: {
    platform: "x",
    name: "X (Twitter)",
    authorizeUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    userInfoUrl: "https://api.twitter.com/2/users/me",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    clientIdEnv: "X_CLIENT_ID",
    clientSecretEnv: "X_CLIENT_SECRET",
    redirectUriEnv: "X_REDIRECT_URI",
    additionalParams: {
      code_challenge_method: "S256",
    },
  },
};

// Get OAuth credentials from environment
export function getOAuthCredentials(platform: OAuthPlatform): {
  clientId: string | undefined;
  clientSecret: string | undefined;
  redirectUri: string | undefined;
  isConfigured: boolean;
} {
  const config = OAUTH_CONFIGS[platform];
  const clientId = process.env[config.clientIdEnv];
  const clientSecret = process.env[config.clientSecretEnv];
  const redirectUri = process.env[config.redirectUriEnv];

  return {
    clientId,
    clientSecret,
    redirectUri,
    isConfigured: !!(clientId && clientSecret && redirectUri),
  };
}

// Generate state parameter for CSRF protection
export function generateOAuthState(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Verify state parameter
export function verifyOAuthState(state: string, storedState: string): boolean {
  return state === storedState;
}

// Build authorization URL
export function buildAuthorizationUrl(
  platform: OAuthPlatform,
  state: string,
  codeChallenge?: string
): string | null {
  const credentials = getOAuthCredentials(platform);
  if (!credentials.isConfigured) return null;

  const config = OAUTH_CONFIGS[platform];
  const params = new URLSearchParams({
    client_id: credentials.clientId!,
    redirect_uri: credentials.redirectUri!,
    scope: config.scopes.join(" "),
    response_type: "code",
    state,
  });

  if (config.additionalParams) {
    Object.entries(config.additionalParams).forEach(([key, value]) => {
      if (key === "code_challenge_method" && codeChallenge) {
        params.set("code_challenge", codeChallenge);
        params.set(key, value);
      } else if (key !== "code_challenge_method") {
        params.set(key, value);
      }
    });
  }

  return `${config.authorizeUrl}?${params.toString()}`;
}

// Platform connection status
export function getPlatformConnectionStatus(platform: OAuthPlatform): {
  isConfigured: boolean;
  missingCredentials: string[];
} {
  const config = OAUTH_CONFIGS[platform];
  const missingCredentials: string[] = [];

  if (!process.env[config.clientIdEnv]) {
    missingCredentials.push(config.clientIdEnv);
  }
  if (!process.env[config.clientSecretEnv]) {
    missingCredentials.push(config.clientSecretEnv);
  }
  if (!process.env[config.redirectUriEnv]) {
    missingCredentials.push(config.redirectUriEnv);
  }

  return {
    isConfigured: missingCredentials.length === 0,
    missingCredentials,
  };
}
