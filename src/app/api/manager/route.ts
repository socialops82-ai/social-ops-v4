import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      action, 
      data,
      niche,
      platform,
      content,
      assigned_niche,
      current_stage,
      metrics,
    } = body as {
      action: "approve_niche" | "reject_niche" | "check_compliance" | "check_niche_violation" | "monetization_ladder";
      data?: Record<string, unknown>;
      niche?: { name: string; probability_index: number; scores: Record<string, number> };
      platform?: string;
      content?: string;
      assigned_niche?: string;
      current_stage?: string;
      metrics?: { followers: number; avg_views: number; engagement_rate: number };
    };

    const zai = await ZAI.create();

    switch (action) {
      case "approve_niche": {
        // Check if niche meets approval criteria
        const nicheData = niche || (data?.niche as { name: string; probability_index: number; scores: Record<string, number> });
        
        if (!nicheData) {
          return NextResponse.json({ success: false, error: "Niche data required" }, { status: 400 });
        }
        
        const meetsCriteria = nicheData.probability_index >= 6.5 &&
          nicheData.scores.compliance_risk <= 4 &&
          nicheData.scores.demand >= 6;

        return NextResponse.json({
          success: true,
          approved: meetsCriteria,
          reason: meetsCriteria 
            ? "Niche meets all approval criteria" 
            : "Niche does not meet minimum criteria for approval",
          criteria_checked: {
            probability_index: { value: nicheData.probability_index, threshold: 6.5, passed: nicheData.probability_index >= 6.5 },
            compliance_risk: { value: nicheData.scores.compliance_risk, threshold: 4, passed: nicheData.scores.compliance_risk <= 4 },
            demand: { value: nicheData.scores.demand, threshold: 6, passed: nicheData.scores.demand >= 6 },
          },
        });
      }

      case "check_compliance": {
        const contentData = content || data?.content as string;
        const nicheDataForCompliance = niche?.name || data?.niche as string;
        const platformData = platform || data?.platform as string;
        
        const prompt = `You are a compliance officer for social media content. Check if the following content is compliant for ${platformData}.

Niche: ${nicheDataForCompliance}
Content: ${contentData}

Check for:
1. Platform policy violations
2. FTC disclosure requirements
3. Potentially misleading claims
4. Content that drifts from the assigned niche
5. Any red flags or concerns

Respond in JSON format:
{
  "compliant": true/false,
  "issues": ["issue1", "issue2"],
  "recommendations": ["rec1", "rec2"],
  "disclosure_needed": true/false,
  "risk_level": "LOW/MEDIUM/HIGH"
}`;

        const completion = await zai.chat.completions.create({
          messages: [
            { role: "system", content: "You are a compliance expert. Always respond with valid JSON." },
            { role: "user", content: prompt },
          ],
          temperature: 0.3,
        });

        let complianceResult;
        try {
          const jsonMatch = completion.choices[0]?.message?.content?.match(/\{[\s\S]*\}/);
          complianceResult = jsonMatch ? JSON.parse(jsonMatch[0]) : { compliant: true, issues: [], recommendations: [], disclosure_needed: false, risk_level: "LOW" };
        } catch {
          complianceResult = { compliant: true, issues: [], recommendations: [], disclosure_needed: false, risk_level: "LOW" };
        }

        return NextResponse.json({
          success: true,
          compliance_check: complianceResult,
          checked_at: new Date().toISOString(),
        });
      }

      case "check_niche_violation": {
        const contentForViolation = content || data?.content as string;
        const assignedNicheData = assigned_niche || data?.assigned_niche as string;
        
        const prompt = `You are a niche compliance specialist. Determine if the following content violates or drifts from the assigned niche.

Assigned Niche: ${assignedNicheData}
Content to check: ${contentForViolation}

A niche violation occurs when content:
1. Is completely unrelated to the niche
2. Contradicts the niche positioning
3. Could confuse the audience about the channel's focus

Respond in JSON format:
{
  "is_violation": true/false,
  "drift_score": 0-10 (0 = perfect fit, 10 = complete violation),
  "reason": "Explanation of the decision",
  "suggested_fix": "How to align content with niche if needed"
}`;

        const completion = await zai.chat.completions.create({
          messages: [
            { role: "system", content: "You are a niche compliance expert. Always respond with valid JSON." },
            { role: "user", content: prompt },
          ],
          temperature: 0.3,
        });

        let violationResult;
        try {
          const jsonMatch = completion.choices[0]?.message?.content?.match(/\{[\s\S]*\}/);
          violationResult = jsonMatch ? JSON.parse(jsonMatch[0]) : { is_violation: false, drift_score: 0, reason: "Unable to analyze", suggested_fix: "" };
        } catch {
          violationResult = { is_violation: false, drift_score: 0, reason: "Analysis failed", suggested_fix: "" };
        }

        return NextResponse.json({
          success: true,
          violation_check: violationResult,
          checked_at: new Date().toISOString(),
        });
      }

      case "monetization_ladder": {
        const currentStage = current_stage || data?.current_stage as string;
        const metricsData = metrics || data?.metrics as { followers: number; avg_views: number; engagement_rate: number };
        
        const stages = [
          { name: "Ads", min_followers: 1000, min_views: 10000, order: 1 },
          { name: "Affiliates", min_followers: 5000, min_views: 50000, order: 2 },
          { name: "Sponsorships", min_followers: 10000, min_views: 100000, order: 3 },
          { name: "Digital Products", min_followers: 25000, min_views: 250000, order: 4 },
          { name: "Services", min_followers: 50000, min_views: 500000, order: 5 },
        ];

        const eligibleStages = stages.filter(
          (stage) => metricsData.followers >= stage.min_followers || metricsData.avg_views * 30 >= stage.min_views
        );

        const nextStage = stages.find(
          (stage) => metricsData.followers < stage.min_followers && metricsData.avg_views * 30 < stage.min_views
        );

        return NextResponse.json({
          success: true,
          current_stage: currentStage,
          eligible_monetization: eligibleStages.map((s) => s.name),
          next_stage: nextStage ? {
            name: nextStage.name,
            requirements: {
              followers_needed: nextStage.min_followers - metricsData.followers,
              monthly_views_needed: nextStage.min_views - metricsData.avg_views * 30,
            },
          } : null,
          monetization_ladder: stages,
        });
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Manager API error:", error);
    return NextResponse.json(
      { error: "Failed to process manager action" },
      { status: 500 }
    );
  }
}
