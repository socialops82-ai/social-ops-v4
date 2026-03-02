import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { BrandKit, BrandNameOptions, BrandBios, VisualIdentity } from "@/types/social-ops";

const generateId = () => Math.random().toString(36).substring(2, 15);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { niche, platform, account_id, target_audience, style_preference } = body as {
      niche: string;
      platform: string;
      account_id: string;
      target_audience?: string;
      style_preference?: "professional" | "trendy" | "edgy" | "mixed";
    };

    const zai = await ZAI.create();

    // Generate brand kit using AI
    const prompt = `You are an expert brand strategist for social media. Create a comprehensive brand kit for a new ${platform} account in the "${niche}" niche.

${target_audience ? `Target audience: ${target_audience}` : ""}
${style_preference ? `Style preference: ${style_preference}` : ""}

Generate a complete brand kit including:
1. 10-20 name options organized by style (professional, trendy, edgy)
2. 5-7 handle variations for ${platform}
3. 5 taglines
4. 3 bios (short: under 150 chars, medium: under 300 chars, keyword-optimized: SEO-friendly)
5. A positioning statement
6. Voice & style guide description
7. 4-5 content pillars
8. Visual identity direction including color palette suggestions

IMPORTANT: Respond in valid JSON format exactly like this:
{
  "name_options": {
    "professional": ["name1", "name2", "name3", "name4", "name5"],
    "trendy": ["name1", "name2", "name3", "name4", "name5"],
    "edgy": ["name1", "name2", "name3", "name4", "name5"]
  },
  "handle_variations": ["handle1", "handle2", "handle3", "handle4", "handle5"],
  "taglines": ["tagline1", "tagline2", "tagline3", "tagline4", "tagline5"],
  "bios": {
    "short": "Short bio under 150 characters",
    "medium": "Medium bio under 300 characters",
    "keyword_optimized": "SEO-friendly bio with relevant keywords"
  },
  "positioning_statement": "One-sentence positioning statement",
  "voice_style_guide": "Description of brand voice and style",
  "content_pillars": ["pillar1", "pillar2", "pillar3", "pillar4"],
  "visual_identity": {
    "color_palette": ["#color1", "#color2", "#color3", "#color4"],
    "typography": "Typography recommendation",
    "mood_board_description": "Visual mood description",
    "logo_direction": "Logo design direction"
  }
}`;

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an expert brand strategist. Always respond with valid JSON. Be creative but professional.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.8,
    });

    const responseText = completion.choices[0]?.message?.content || "{}";
    
    let brandData: {
      name_options: BrandNameOptions;
      handle_variations: string[];
      taglines: string[];
      bios: BrandBios;
      positioning_statement: string;
      voice_style_guide: string;
      content_pillars: string[];
      visual_identity: VisualIdentity;
    };
    
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        brandData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch {
      // Fallback brand kit
      brandData = {
        name_options: {
          professional: [`${niche} Pro`, `${niche} Expert`, `${niche} Academy`, `${niche} Insights`, `${niche} Mastery`],
          trendy: [`${niche} Vibes`, `${niche} Daily`, `The ${niche} Hub`, `${niche} Zone`, `${niche} Life`],
          edgy: [`${niche} Unleashed`, `${niche} Raw`, `${niche} Uncut`, `${niche} Underground`, `${niche} Rebel`],
        },
        handle_variations: [`@${niche.toLowerCase().replace(/\s/g, '')}pro`, `@${niche.toLowerCase().replace(/\s/g, '')}daily`, `@the${niche.toLowerCase().replace(/\s/g, '')}`, `@${niche.toLowerCase().replace(/\s/g, '')}hub`, `@${niche.toLowerCase().replace(/\s/g, '')}zone`],
        taglines: [`Your ${niche} Journey Starts Here`, `Master ${niche} With Us`, `${niche} Made Simple`, `The ${niche} Authority`, `Elevate Your ${niche} Game`],
        bios: {
          short: `Your go-to source for ${niche}. Expert tips, insights & strategies.`,
          medium: `Helping you master ${niche} with expert tips, proven strategies, and actionable insights. Join our community of ${niche} enthusiasts!`,
          keyword_optimized: `${niche} expert | ${niche} tips | ${niche} strategies | ${niche} for beginners | Learn ${niche} | ${niche} community`,
        },
        positioning_statement: `The premier destination for ${niche} education and community on ${platform}.`,
        voice_style_guide: `Professional yet approachable. Educational focus with a conversational tone. Build trust through expertise while remaining relatable.`,
        content_pillars: [`Educational ${niche} content`, `Tips and tricks`, `Community engagement`, `Industry news`, `Q&A and tutorials`],
        visual_identity: {
          color_palette: ["#1E3A5F", "#3498DB", "#ECF0F1", "#E74C3C"],
          typography: "Clean sans-serif headers, readable body text",
          mood_board_description: "Professional, trustworthy, modern with subtle energy",
          logo_direction: "Clean wordmark with icon representing the niche",
        },
      };
    }

    const brandKit: BrandKit = {
      id: generateId(),
      account_id,
      name_options: brandData.name_options,
      handle_variations: brandData.handle_variations,
      taglines: brandData.taglines,
      bios: brandData.bios,
      positioning_statement: brandData.positioning_statement,
      voice_style_guide: brandData.voice_style_guide,
      content_pillars: brandData.content_pillars,
      visual_identity: brandData.visual_identity,
    };

    return NextResponse.json({
      success: true,
      brand_kit: brandKit,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Brand Kit API error:", error);
    return NextResponse.json(
      { error: "Failed to generate brand kit" },
      { status: 500 }
    );
  }
}
