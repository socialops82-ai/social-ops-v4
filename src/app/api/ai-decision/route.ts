import { NextRequest, NextResponse } from "next/server";
import { aiDecisionService } from "@/lib/ai-decision-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body as {
      action: "evaluate_niche" | "content_strategy" | "evaluate_content" | "strategic_decision" | "brand_identity";
      data: Record<string, unknown>;
    };

    switch (action) {
      case "evaluate_niche": {
        const niche = data as {
          name: string;
          description: string;
          platform: string;
          scores: Record<string, number>;
          probability_index: number;
        };
        
        const decision = await aiDecisionService.evaluateNiche(niche);
        return NextResponse.json({ success: true, decision });
      }

      case "content_strategy": {
        const { niche, platform } = data as { niche: string; platform: string };
        const strategy = await aiDecisionService.generateContentStrategy(niche, platform);
        return NextResponse.json({ success: true, strategy });
      }

      case "evaluate_content": {
        const content = data as {
          title: string;
          description: string;
          hook: string;
          niche: string;
          platform: string;
        };
        
        const decision = await aiDecisionService.evaluateContent(content);
        return NextResponse.json({ success: true, decision });
      }

      case "strategic_decision": {
        const context = data as {
          accounts: Array<{ platform: string; niche: string; status: string }>;
          niches: Array<{ name: string; platform: string; approved: boolean }>;
          goals: string[];
          current_phase: string;
        };
        
        const decision = await aiDecisionService.strategicDecision(context);
        return NextResponse.json({ success: true, decision });
      }

      case "brand_identity": {
        const { niche, platform } = data as { niche: string; platform: string };
        const brand = await aiDecisionService.generateBrandIdentity(niche, platform);
        return NextResponse.json({ success: true, brand });
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("AI decision error:", error);
    return NextResponse.json(
      { error: "Failed to process AI decision" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: "AI Decision Service",
    capabilities: [
      "evaluate_niche - AI-powered niche evaluation and approval decisions",
      "content_strategy - Generate content strategies for niches",
      "evaluate_content - Evaluate content for publication readiness",
      "strategic_decision - Get AI recommendations for next actions",
      "brand_identity - Generate brand identity recommendations",
    ],
    status: "active",
  });
}
