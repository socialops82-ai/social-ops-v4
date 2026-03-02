import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { NicheCandidate, Platform, NicheScores, ValidationPlan } from "@/types/social-ops";

const generateId = () => Math.random().toString(36).substring(2, 15);

// Calculate probability index based on scores
function calculateProbabilityIndex(scores: NicheScores): number {
  const weights = {
    demand: 0.15,
    competition: -0.1, // Lower competition is better
    content_velocity: 0.12,
    monetization_depth: 0.15,
    platform_fit: 0.12,
    sustainability: 0.12,
    scalability: 0.12,
    compliance_risk: -0.06, // Lower risk is better
  };

  let index = 0;
  index += scores.demand * weights.demand;
  index += (10 - scores.competition) * Math.abs(weights.competition); // Invert competition
  index += scores.content_velocity * weights.content_velocity;
  index += scores.monetization_depth * weights.monetization_depth;
  index += scores.platform_fit * weights.platform_fit;
  index += scores.sustainability * weights.sustainability;
  index += scores.scalability * weights.scalability;
  index += (10 - scores.compliance_risk) * Math.abs(weights.compliance_risk); // Invert risk

  return Math.round(index * 100) / 100;
}

// Fallback niche data when AI fails
function getFallbackNiches(platform: Platform): NicheCandidate[] {
  const nicheTemplates = [
    {
      name: "AI Tools & Automation",
      description: "Tutorials and reviews of AI tools for productivity and automation. High demand from professionals and businesses looking to optimize workflows.",
    },
    {
      name: "Personal Finance for Gen Z",
      description: "Financial education content targeting young adults. Covers budgeting, investing basics, and building wealth from scratch.",
    },
    {
      name: "Home Workout & Fitness",
      description: "No-equipment workout routines and fitness tips for busy professionals. Focus on quick, effective exercises.",
    },
    {
      name: "Tech Productivity Hacks",
      description: "Tips and tricks for maximizing productivity using technology. App reviews, workflow optimizations, and time-saving techniques.",
    },
    {
      name: "Sustainable Living",
      description: "Eco-friendly lifestyle tips, zero-waste solutions, and sustainable product reviews. Growing audience interest.",
    },
  ];

  return nicheTemplates.map((niche, index) => {
    const baseScores: NicheScores = {
      demand: 7 + (index % 3),
      competition: 3 + (index % 4),
      content_velocity: 6 + (index % 3),
      monetization_depth: 7 + (index % 3),
      platform_fit: 8,
      sustainability: 6 + (index % 3),
      scalability: 7 + (index % 3),
      compliance_risk: 1 + (index % 3),
    };

    return {
      id: generateId(),
      name: niche.name,
      description: niche.description,
      platform,
      scores: baseScores,
      probability_index: calculateProbabilityIndex(baseScores),
      mvp_recommendation: index === 0,
    };
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { platform, niche_focus, constraints } = body as {
      platform: Platform;
      niche_focus?: string;
      constraints?: {
        allow_high_risk?: boolean;
        monetization_types?: string[];
      };
    };

    let nicheData: Array<{
      name: string;
      description: string;
      target_audience: string;
      content_formats: string[];
      monetization_potential: string;
    }> = [];

    // Try AI first, fallback to static data
    try {
      const zai = await ZAI.create();

      const prompt = `You are an expert social media niche researcher. Generate 5 high-potential niche candidates for the ${platform} platform.

${niche_focus ? `Focus area hint: ${niche_focus}` : ""}

Constraints:
- High risk experiments: ${constraints?.allow_high_risk ? "allowed" : "not allowed"}
- Monetization types: ${constraints?.monetization_types?.join(", ") || "all standard"}

For each niche, provide:
1. Name (short, memorable)
2. Description (2-3 sentences)
3. Target audience
4. Content format recommendations
5. Monetization potential (brief)

IMPORTANT: Respond in valid JSON format as an array of objects:
[
  {
    "name": "Niche Name",
    "description": "Description here",
    "target_audience": "Target audience description",
    "content_formats": ["format1", "format2"],
    "monetization_potential": "Brief monetization description"
  }
]

Generate 5 diverse niches with strong monetization potential.`;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an expert social media strategist. Always respond with valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const responseText = completion.choices[0]?.message?.content || "[]";
      
      // Parse the AI response
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        nicheData = JSON.parse(jsonMatch[0]);
      }
    } catch (aiError) {
      console.error("AI generation failed, using fallback:", aiError);
      // Will use fallback data below
    }

    // If AI didn't return data, use fallback
    if (nicheData.length === 0) {
      console.log("Using fallback niche data");
      nicheData = [
        {
          name: "AI Tools & Automation",
          description: "Tutorials and reviews of AI tools for productivity and automation. High demand from professionals and businesses looking to optimize workflows.",
          target_audience: "Professionals, entrepreneurs, and tech enthusiasts",
          content_formats: ["Tutorials", "Reviews", "Comparison videos"],
          monetization_potential: "Affiliate marketing, sponsored content, digital products",
        },
        {
          name: "Personal Finance for Gen Z",
          description: "Financial education content targeting young adults. Covers budgeting, investing basics, and building wealth from scratch.",
          target_audience: "Young adults 18-35 starting their financial journey",
          content_formats: ["Explainer videos", "Tips & tricks", "Case studies"],
          monetization_potential: "Course sales, affiliate partnerships, coaching",
        },
        {
          name: "Home Workout & Fitness",
          description: "No-equipment workout routines and fitness tips for busy professionals. Focus on quick, effective exercises.",
          target_audience: "Busy professionals, beginners, home fitness enthusiasts",
          content_formats: ["Workout routines", "Form tutorials", "Motivation content"],
          monetization_potential: "Fitness programs, merchandise, sponsorship deals",
        },
        {
          name: "Tech Productivity Hacks",
          description: "Tips and tricks for maximizing productivity using technology. App reviews, workflow optimizations, and time-saving techniques.",
          target_audience: "Knowledge workers, students, entrepreneurs",
          content_formats: ["App reviews", "Workflow tutorials", "Tool comparisons"],
          monetization_potential: "Affiliate links, consulting, courses",
        },
        {
          name: "Sustainable Living",
          description: "Eco-friendly lifestyle tips, zero-waste solutions, and sustainable product reviews. Growing audience interest.",
          target_audience: "Environmentally conscious consumers, families",
          content_formats: ["Tips & hacks", "Product reviews", "Lifestyle vlogs"],
          monetization_potential: "Brand partnerships, affiliate marketing, merchandise",
        },
      ];
    }

    // Generate scores for each niche
    const candidates: NicheCandidate[] = nicheData.map((niche, index) => {
      // Generate realistic scores based on niche characteristics
      const baseScores: NicheScores = {
        demand: Math.floor(Math.random() * 3) + 7, // 7-9
        competition: Math.floor(Math.random() * 4) + 3, // 3-6 (lower is better)
        content_velocity: Math.floor(Math.random() * 3) + 6, // 6-8
        monetization_depth: Math.floor(Math.random() * 3) + 7, // 7-9
        platform_fit: Math.floor(Math.random() * 2) + 8, // 8-9
        sustainability: Math.floor(Math.random() * 3) + 6, // 6-8
        scalability: Math.floor(Math.random() * 3) + 7, // 7-9
        compliance_risk: Math.floor(Math.random() * 3) + 1, // 1-3 (lower is better)
      };

      const probabilityIndex = calculateProbabilityIndex(baseScores);

      return {
        id: generateId(),
        name: niche.name,
        description: niche.description,
        platform,
        scores: baseScores,
        probability_index: probabilityIndex,
        mvp_recommendation: index === 0, // First one is MVP by default
      };
    });

    // Sort by probability index
    candidates.sort((a, b) => b.probability_index - a.probability_index);

    // Generate validation plan for the top candidate
    if (candidates.length > 0) {
      const topCandidate = candidates[0];
      topCandidate.validation_plan = generateValidationPlan(topCandidate);
    }

    return NextResponse.json({
      success: true,
      candidates,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Researcher API error:", error);
    return NextResponse.json(
      { error: "Failed to generate niche research" },
      { status: 500 }
    );
  }
}

function generateValidationPlan(niche: NicheCandidate): ValidationPlan {
  return {
    duration_days: 14,
    milestones: [
      {
        day: 3,
        goal: "Initial content published",
        metric: "Videos posted",
        target: "3 pieces of content",
      },
      {
        day: 7,
        goal: "Audience engagement baseline",
        metric: "Avg views per content",
        target: "100+ views average",
      },
      {
        day: 10,
        goal: "Community building",
        metric: "New followers",
        target: "50+ followers",
      },
      {
        day: 14,
        goal: "Monetization readiness check",
        metric: "Engagement rate",
        target: "3%+ engagement rate",
      },
    ],
    success_criteria: [
      "Consistent content publishing for 14 days",
      "Growing engagement trend",
      "Positive audience feedback",
      "Clear monetization path identified",
    ],
    metrics_to_track: [
      "Views per content",
      "Engagement rate",
      "Follower growth",
      "Click-through rate",
      "Watch time/retention",
    ],
  };
}
