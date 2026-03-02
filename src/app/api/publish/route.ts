import { NextRequest, NextResponse } from "next/server";

// Platform-specific publishing configurations
const PUBLISH_CONFIGS = {
  youtube: {
    name: "YouTube",
    uploadUrl: "https://www.googleapis.com/upload/youtube/v3/videos",
    apiVersion: "v3",
    maxTitleLength: 100,
    maxDescriptionLength: 5000,
  },
  tiktok: {
    name: "TikTok",
    uploadUrl: "https://open-api.tiktok.com/share/video/upload/",
    maxTitleLength: 150,
    maxDescriptionLength: 2200,
  },
  instagram: {
    name: "Instagram",
    graphUrl: "https://graph.instagram.com",
    maxCaptionLength: 2200,
  },
  x: {
    name: "X (Twitter)",
    apiUrl: "https://api.twitter.com/2/tweets",
    maxTweetLength: 280,
  },
};

interface PublishRequest {
  platform: string;
  content: {
    title: string;
    description: string;
    mediaUrl?: string;
    mediaType?: "image" | "video";
    tags?: string[];
  };
  accessToken: string;
  scheduleFor?: string;
}

// Simulate publishing to platform (in production, this would call real APIs)
async function publishToPlatform(request: PublishRequest): Promise<{
  success: boolean;
  postId?: string;
  postUrl?: string;
  error?: string;
  simulated?: boolean;
}> {
  const { platform, content } = request;
  const config = PUBLISH_CONFIGS[platform as keyof typeof PUBLISH_CONFIGS];

  if (!config) {
    return { success: false, error: `Unsupported platform: ${platform}` };
  }

  // In a real implementation, this would make actual API calls to each platform
  // For now, we simulate the publishing process

  // Simulate API latency
  await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 2000));

  // Simulate success (in production, handle actual API responses)
  const postId = `${platform}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;

  // Generate mock post URL
  const postUrls: Record<string, string> = {
    youtube: `https://youtube.com/watch?v=${postId}`,
    tiktok: `https://tiktok.com/@user/video/${postId}`,
    instagram: `https://instagram.com/p/${postId}`,
    x: `https://x.com/user/status/${postId}`,
  };

  return {
    success: true,
    postId,
    postUrl: postUrls[platform],
    simulated: true,
  };
}

// Real publishing functions (would be used with actual OAuth tokens)
async function publishToTwitter(content: { title: string; description: string }, accessToken: string) {
  try {
    const tweetText = content.title + (content.description ? `\n\n${content.description}` : "");
    const truncatedText = tweetText.slice(0, 280);

    const response = await fetch("https://api.twitter.com/2/tweets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: truncatedText }),
    });

    const data = await response.json();

    if (response.ok) {
      return {
        success: true,
        postId: data.data?.id,
        postUrl: `https://x.com/user/status/${data.data?.id}`,
      };
    }

    return { success: false, error: data.detail || "Failed to post tweet" };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { platform, content, accessToken, scheduleFor, mode } = body;

    // Validate required fields
    if (!platform || !content) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: platform, content" },
        { status: 400 }
      );
    }

    // Validate platform
    const validPlatforms = ["youtube", "tiktok", "instagram", "x"];
    if (!validPlatforms.includes(platform)) {
      return NextResponse.json({ success: false, error: `Invalid platform: ${platform}` }, { status: 400 });
    }

    // Check for real OAuth token
    const hasRealToken = accessToken && accessToken !== "demo_token" && accessToken.length > 20;

    if (mode === "preview") {
      // Return preview data without publishing
      const config = PUBLISH_CONFIGS[platform as keyof typeof PUBLISH_CONFIGS];
      return NextResponse.json({
        success: true,
        preview: {
          platform,
          platformName: config.name,
          title: content.title,
          description: content.description,
          characterCount: {
            title: content.title?.length || 0,
            description: content.description?.length || 0,
            maxTitle: config.maxTitleLength,
            maxDescription: config.maxDescriptionLength,
          },
          readyToPublish: true,
          warnings: [],
        },
      });
    }

    // Handle scheduling
    if (scheduleFor) {
      const scheduledDate = new Date(scheduleFor);
      if (scheduledDate <= new Date()) {
        return NextResponse.json({ success: false, error: "Schedule time must be in the future" }, { status: 400 });
      }

      // In production, save to database and use a job queue
      return NextResponse.json({
        success: true,
        scheduled: true,
        platform,
        scheduledFor: scheduledDate.toISOString(),
        content,
        message: `Content scheduled for ${scheduledDate.toLocaleString()}`,
      });
    }

    // Publish immediately
    let result;

    if (hasRealToken && platform === "x") {
      // Use real Twitter API
      result = await publishToTwitter(content, accessToken);
    } else if (hasRealToken) {
      // Would use real APIs for other platforms
      result = await publishToPlatform({ platform, content, accessToken });
    } else {
      // Simulate publishing for demo
      result = await publishToPlatform({ platform, content, accessToken: "demo_token" });
      result.simulated = true;
    }

    return NextResponse.json({
      ...result,
      platform,
      publishedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Publish error:", error);
    return NextResponse.json({ success: false, error: "Publish failed" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    platforms: Object.entries(PUBLISH_CONFIGS).map(([key, config]) => ({
      id: key,
      name: config.name,
      limits: {
        maxTitleLength: config.maxTitleLength,
        maxDescriptionLength: config.maxDescriptionLength,
      },
    })),
    message: "POST to /api/publish with { platform, content, accessToken? } to publish",
  });
}
