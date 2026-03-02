import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { ContentIdea, ProductionBrief } from "@/types/social-ops";

const generateId = () => Math.random().toString(36).substring(2, 15);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      niche, 
      platform, 
      contentType = "ideas", 
      count = 20,
      account_name,
      target_audience
    } = body as {
      niche: string;
      platform: string;
      contentType?: "ideas" | "briefs" | "scripts";
      count?: number;
      account_name?: string;
      target_audience?: string;
    };

    const zai = await ZAI.create();

    if (contentType === "ideas" || contentType === "scripts") {
      // Generate content ideas
      const prompt = `You are an expert content strategist for ${platform}. Generate ${Math.min(count, 20)} unique content ideas for the niche: "${niche}".

${target_audience ? `Target audience: ${target_audience}` : ""}
${account_name ? `Account name: ${account_name}` : ""}

Each idea should be:
1. Relevant to the niche (NO topic drift)
2. Engaging and shareable
3. Platform-optimized for ${platform}
4. Monetization-friendly

IMPORTANT: Respond in valid JSON format as an array:
[
  {
    "title": "Content Title",
    "description": "Brief description of the content",
    "format": "Video/Image/Carousel/etc",
    "hook": "Opening hook or attention grabber",
    "estimated_engagement": "High/Medium/Low",
    "cta": "Call to action"
  }
]

Generate exactly ${Math.min(count, 20)} content ideas.`;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an expert content creator. Always respond with valid JSON. Stay strictly within the assigned niche.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.8,
      });

      const responseText = completion.choices[0]?.message?.content || "[]";
      
      let ideasData: Array<{
        title: string;
        description: string;
        format: string;
        hook: string;
        estimated_engagement: string;
        cta: string;
      }> = [];
      
      try {
        const jsonMatch = responseText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          ideasData = JSON.parse(jsonMatch[0]);
        }
      } catch {
        console.error("Failed to parse content ideas as JSON");
      }

      const contentIdeas: ContentIdea[] = ideasData.map((idea) => ({
        id: generateId(),
        title: idea.title,
        description: idea.description,
        format: idea.format,
        hook: idea.hook,
        estimated_engagement: idea.estimated_engagement,
        niche,
      }));

      return NextResponse.json({
        success: true,
        content_ideas: contentIdeas,
        niche,
        platform,
        generated_at: new Date().toISOString(),
      });
    } else if (contentType === "briefs") {
      // Generate production briefs
      const prompt = `You are an expert content producer. Generate 5 detailed production briefs for the niche: "${niche}" on ${platform}.

${target_audience ? `Target audience: ${target_audience}` : ""}

Each brief should include:
1. Title and format
2. Script outline
3. Key talking points (3-5)
4. Call to action
5. Whether disclosure is needed (for sponsored/affiliate content)

IMPORTANT: Respond in valid JSON format as an array:
[
  {
    "title": "Brief Title",
    "format": "Video/Image/Carousel",
    "duration": "Estimated length",
    "script_outline": "Brief script outline",
    "key_points": ["point1", "point2", "point3"],
    "call_to_action": "CTA text",
    "disclosure_required": true/false
  }
]

Generate 5 production briefs.`;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an expert content producer. Always respond with valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const responseText = completion.choices[0]?.message?.content || "[]";
      
      let briefsData: Array<{
        title: string;
        format: string;
        duration: string;
        script_outline: string;
        key_points: string[];
        call_to_action: string;
        disclosure_required: boolean;
      }> = [];
      
      try {
        const jsonMatch = responseText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          briefsData = JSON.parse(jsonMatch[0]);
        }
      } catch {
        console.error("Failed to parse production briefs as JSON");
      }

      const productionBriefs: ProductionBrief[] = briefsData.map((brief) => ({
        id: generateId(),
        title: brief.title,
        format: brief.format,
        duration: brief.duration,
        script_outline: brief.script_outline,
        key_points: brief.key_points,
        call_to_action: brief.call_to_action,
        disclosure_required: brief.disclosure_required,
        niche,
      }));

      return NextResponse.json({
        success: true,
        production_briefs: productionBriefs,
        niche,
        platform,
        generated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  } catch (error) {
    console.error("Content API error:", error);
    return NextResponse.json(
      { error: "Failed to generate content" },
      { status: 500 }
    );
  }
}
