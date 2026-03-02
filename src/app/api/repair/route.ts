import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { DetectedIssue } from "@/types/social-ops";

const generateId = () => Math.random().toString(36).substring(2, 15);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      action, 
      data 
    } = body as {
      action: "detect_issues" | "analyze_root_cause" | "apply_fix" | "system_health_check";
      data: Record<string, unknown>;
    };

    const zai = await ZAI.create();

    switch (action) {
      case "detect_issues": {
        const { account, recent_content, performance_metrics } = data as {
          account: { assigned_niche: string; platform: string; account_name: string };
          recent_content: Array<{ title: string; description: string; niche: string }>;
          performance_metrics: { engagement_rate: number; follower_growth: number; content_velocity: number };
        };

        const issues: DetectedIssue[] = [];

        // Check for niche drift
        if (recent_content && recent_content.length > 0) {
          for (const content of recent_content) {
            if (content.niche && content.niche !== account.assigned_niche) {
              issues.push({
                id: generateId(),
                type: "NICHE_DRIFT",
                severity: "HIGH",
                description: `Content "${content.title}" is outside the assigned niche "${account.assigned_niche}"`,
                root_cause: "Content creator deviation from niche strategy",
                recommended_fix: "Remove or revise content to align with niche",
                status: "DETECTED",
                detected_at: new Date().toISOString(),
              });
            }
          }
        }

        // Check for performance issues
        if (performance_metrics) {
          if (performance_metrics.engagement_rate < 0.01) {
            issues.push({
              id: generateId(),
              type: "WORKFLOW_FAILURE",
              severity: "MEDIUM",
              description: `Low engagement rate (${(performance_metrics.engagement_rate * 100).toFixed(2)}%) detected`,
              root_cause: "Content may not be resonating with audience",
              recommended_fix: "Review content strategy and audience targeting",
              status: "DETECTED",
              detected_at: new Date().toISOString(),
            });
          }

          if (performance_metrics.follower_growth < 0) {
            issues.push({
              id: generateId(),
              type: "WORKFLOW_FAILURE",
              severity: "HIGH",
              description: "Negative follower growth detected",
              root_cause: "Potential content quality or relevance issues",
              recommended_fix: "Audit recent content and audience feedback",
              status: "DETECTED",
              detected_at: new Date().toISOString(),
            });
          }
        }

        return NextResponse.json({
          success: true,
          issues_detected: issues.length,
          issues,
          detected_at: new Date().toISOString(),
        });
      }

      case "analyze_root_cause": {
        const { issue, context } = data as {
          issue: DetectedIssue;
          context: Record<string, unknown>;
        };

        const prompt = `You are a social media operations analyst. Perform a root cause analysis for the following issue:

Issue Type: ${issue.type}
Severity: ${issue.severity}
Description: ${issue.description}
Context: ${JSON.stringify(context, null, 2)}

Provide a detailed root cause analysis including:
1. Primary root cause
2. Contributing factors
3. Systemic issues that may have allowed this
4. Recommended fix
5. Preventive measures

Respond in JSON format:
{
  "primary_cause": "Description of primary root cause",
  "contributing_factors": ["factor1", "factor2"],
  "systemic_issues": ["issue1", "issue2"],
  "recommended_fix": "Detailed fix recommendation",
  "preventive_measures": ["measure1", "measure2"],
  "estimated_resolution_time": "Time estimate"
}`;

        const completion = await zai.chat.completions.create({
          messages: [
            { role: "system", content: "You are an expert operations analyst. Always respond with valid JSON." },
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
        });

        let analysis;
        try {
          const jsonMatch = completion.choices[0]?.message?.content?.match(/\{[\s\S]*\}/);
          analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
        } catch {
          analysis = null;
        }

        return NextResponse.json({
          success: true,
          issue_id: issue.id,
          root_cause_analysis: analysis,
          analyzed_at: new Date().toISOString(),
        });
      }

      case "apply_fix": {
        const { issue, fix_strategy } = data as {
          issue: DetectedIssue;
          fix_strategy?: string;
        };

        // Simulate fix application
        const fixApplied = {
          issue_id: issue.id,
          fix_applied: true,
          fix_strategy: fix_strategy || issue.recommended_fix,
          applied_at: new Date().toISOString(),
          status: "RESOLVED",
          follow_up_required: issue.severity === "HIGH" || issue.severity === "CRITICAL",
        };

        return NextResponse.json({
          success: true,
          fix_result: fixApplied,
        });
      }

      case "system_health_check": {
        const { accounts, config, recent_events } = data as {
          accounts: Array<{ status: string; assigned_niche: string }>;
          config: { agents_enabled: Record<string, boolean>; platforms_active: string[] };
          recent_events: Array<{ type: string; severity: string }>;
        };

        const healthReport = {
          overall_status: "HEALTHY" as "HEALTHY" | "DEGRADED" | "CRITICAL",
          active_accounts: accounts.filter((a) => a.status === "ACTIVE").length,
          total_accounts: accounts.length,
          agents_status: config.agents_enabled,
          active_platforms: config.platforms_active,
          recent_issues: recent_events.filter((e) => e.severity === "ERROR" || e.severity === "WARNING").length,
          recommendations: [] as string[],
        };

        // Add recommendations based on analysis
        if (healthReport.recent_issues > 5) {
          healthReport.overall_status = "DEGRADED";
          healthReport.recommendations.push("Multiple recent issues detected - review event log");
        }

        if (healthReport.active_accounts === 0) {
          healthReport.recommendations.push("No active accounts - consider activating an account");
        }

        if (healthReport.recent_issues > 10) {
          healthReport.overall_status = "CRITICAL";
          healthReport.recommendations.push("Critical number of issues - immediate attention required");
        }

        return NextResponse.json({
          success: true,
          health_report: healthReport,
          checked_at: new Date().toISOString(),
        });
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Repair API error:", error);
    return NextResponse.json(
      { error: "Failed to process repair action" },
      { status: 500 }
    );
  }
}
