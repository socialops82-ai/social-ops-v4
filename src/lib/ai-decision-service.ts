// AI Decision Service - Uses LLM for intelligent agent decisions
import ZAI from "z-ai-web-dev-sdk";

export interface AIDecision {
  decision: "approve" | "reject" | "modify" | "pending";
  confidence: number; // 0-100
  reasoning: string;
  recommendations: string[];
  risk_factors: string[];
  next_action?: string;
}

export interface NicheEvaluation {
  niche_name: string;
  viability_score: number;
  market_demand: "low" | "medium" | "high" | "very_high";
  competition_level: "low" | "medium" | "high" | "saturated";
  monetization_potential: number;
  content_feasibility: number;
  recommended: boolean;
  key_insights: string[];
  content_angles: string[];
}

export interface ContentDecision {
  content_id: string;
  should_publish: boolean;
  optimal_time?: string;
  platform_fit_score: number;
  engagement_prediction: "low" | "medium" | "high" | "viral_potential";
  improvements: string[];
  compliance_issues: string[];
}

class AIDecisionService {
  private async getAIResponse(systemPrompt: string, userPrompt: string): Promise<string> {
    try {
      const zai = await ZAI.create();
      const completion = await zai.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      return completion.choices[0]?.message?.content || "";
    } catch (error) {
      console.error("AI decision error:", error);
      throw error;
    }
  }

  private parseJSON<T>(response: string): T | null {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as T;
      }
      return null;
    } catch {
      return null;
    }
  }

  // Evaluate a niche candidate for approval
  async evaluateNiche(niche: {
    name: string;
    description: string;
    platform: string;
    scores: Record<string, number>;
    probability_index: number;
  }): Promise<AIDecision> {
    const systemPrompt = `You are an expert business strategist and content market analyst. Your role is to evaluate niche opportunities for social media monetization.

You make data-driven decisions considering:
1. Market demand and growth potential
2. Competition intensity and saturation
3. Content creation feasibility
4. Monetization opportunities
5. Long-term sustainability
6. Platform-specific factors

Always respond with valid JSON in this exact format:
{
  "decision": "approve" | "reject" | "modify",
  "confidence": 0-100,
  "reasoning": "Detailed explanation of your decision",
  "recommendations": ["actionable recommendation 1", "recommendation 2"],
  "risk_factors": ["risk 1", "risk 2"],
  "next_action": "What should happen next if approved"
}`;

    const userPrompt = `Evaluate this niche opportunity for ${niche.platform}:

Niche: ${niche.name}
Description: ${niche.description}
Probability Index: ${niche.probability_index}/10

Scores:
- Demand: ${niche.scores.demand}/10
- Competition: ${niche.scores.competition}/10 (lower is better)
- Content Velocity: ${niche.scores.content_velocity}/10
- Monetization Depth: ${niche.scores.monetization_depth}/10
- Platform Fit: ${niche.scores.platform_fit}/10
- Sustainability: ${niche.scores.sustainability}/10
- Scalability: ${niche.scores.scalability}/10
- Compliance Risk: ${niche.scores.compliance_risk}/10 (lower is better)

Make a decision: approve, reject, or modify (needs adjustments before approval).`;

    const response = await this.getAIResponse(systemPrompt, userPrompt);
    const decision = this.parseJSON<AIDecision>(response);

    return decision || {
      decision: "pending",
      confidence: 50,
      reasoning: "Unable to evaluate niche at this time",
      recommendations: ["Manual review recommended"],
      risk_factors: ["AI evaluation unavailable"],
    };
  }

  // Generate content strategy for a niche
  async generateContentStrategy(niche: string, platform: string): Promise<{
    content_pillars: string[];
    posting_schedule: string;
    first_week_content: string[];
    engagement_tactics: string[];
    monetization_timeline: string;
  }> {
    const systemPrompt = `You are a content strategy expert specializing in ${platform}. Create actionable content strategies that maximize growth and monetization.

Respond with valid JSON:
{
  "content_pillars": ["pillar 1", "pillar 2", "pillar 3"],
  "posting_schedule": "Recommended posting frequency and timing",
  "first_week_content": ["content idea 1", "idea 2", "idea 3", "idea 4", "idea 5"],
  "engagement_tactics": ["tactic 1", "tactic 2", "tactic 3"],
  "monetization_timeline": "Timeline and milestones for monetization"
}`;

    const userPrompt = `Create a content strategy for:
Niche: ${niche}
Platform: ${platform}

Focus on:
1. Building authority in the niche
2. Maximizing engagement
3. Setting up for monetization
4. Creating viral potential content`;

    const response = await this.getAIResponse(systemPrompt, userPrompt);
    const strategy = this.parseJSON<{
      content_pillars: string[];
      posting_schedule: string;
      first_week_content: string[];
      engagement_tactics: string[];
      monetization_timeline: string;
    }>(response);

    return strategy || {
      content_pillars: ["Educational content", "Trending topics", "Behind-the-scenes"],
      posting_schedule: "1-2 posts per day during peak hours",
      first_week_content: ["Introduction post", "Value-driven tip", "Engagement question"],
      engagement_tactics: ["Ask questions", "Use trending sounds", "Engage with comments"],
      monetization_timeline: "Start monetization after reaching platform requirements",
    };
  }

  // Decide on content approval
  async evaluateContent(content: {
    title: string;
    description: string;
    hook: string;
    niche: string;
    platform: string;
  }): Promise<ContentDecision> {
    const systemPrompt = `You are a content quality and compliance expert. Evaluate content for publication readiness.

Consider:
1. Alignment with niche
2. Platform-specific optimization
3. Engagement potential
4. Compliance with platform policies
5. Call-to-action effectiveness

Respond with valid JSON:
{
  "content_id": "provided or generated",
  "should_publish": true/false,
  "optimal_time": "best time to post",
  "platform_fit_score": 0-100,
  "engagement_prediction": "low" | "medium" | "high" | "viral_potential",
  "improvements": ["improvement 1", "improvement 2"],
  "compliance_issues": ["issue 1", "issue 2"]
}`;

    const userPrompt = `Evaluate this content for ${content.platform}:

Niche: ${content.niche}
Title: ${content.title}
Description: ${content.description}
Hook: ${content.hook}

Is this ready to publish? What improvements would increase engagement?`;

    const response = await this.getAIResponse(systemPrompt, userPrompt);
    const decision = this.parseJSON<ContentDecision>(response);

    return decision || {
      content_id: "",
      should_publish: true,
      platform_fit_score: 70,
      engagement_prediction: "medium",
      improvements: [],
      compliance_issues: [],
    };
  }

  // Make strategic decision for next action
  async strategicDecision(context: {
    accounts: Array<{ platform: string; niche: string; status: string }>;
    niches: Array<{ name: string; platform: string; approved: boolean }>;
    goals: string[];
    current_phase: string;
  }): Promise<{
    recommended_action: string;
    priority: "low" | "medium" | "high" | "urgent";
    reasoning: string;
    affected_agents: string[];
    expected_outcome: string;
  }> {
    const systemPrompt = `You are a strategic advisor for a multi-platform social media monetization system.

Analyze the current state and recommend the best next action to maximize growth and revenue.

Respond with valid JSON:
{
  "recommended_action": "Specific action to take",
  "priority": "low" | "medium" | "high" | "urgent",
  "reasoning": "Why this action is recommended",
  "affected_agents": ["agent names that should execute this"],
  "expected_outcome": "What we expect to happen"
}`;

    const userPrompt = `Current system state:

Current Phase: ${context.current_phase}
Goals: ${context.goals.join(", ")}

Accounts:
${context.accounts.map((a) => `- ${a.platform}: ${a.niche} (${a.status})`).join("\n")}

Niches:
${context.niches.map((n) => `- ${n.name} on ${n.platform} (${n.approved ? "Approved" : "Pending"})`).join("\n")}

What should the system do next?`;

    const response = await this.getAIResponse(systemPrompt, userPrompt);
    const decision = this.parseJSON<{
      recommended_action: string;
      priority: "low" | "medium" | "high" | "urgent";
      reasoning: string;
      affected_agents: string[];
      expected_outcome: string;
    }>(response);

    return decision || {
      recommended_action: "Continue with research phase",
      priority: "medium",
      reasoning: "System requires more data",
      affected_agents: ["RESEARCHER"],
      expected_outcome: "Discover new niche opportunities",
    };
  }

  // Generate brand identity recommendations
  async generateBrandIdentity(niche: string, platform: string): Promise<{
    brand_voice: string;
    visual_style: string;
    content_tone: string;
    unique_selling_proposition: string;
    name_suggestions: string[];
    tagline_options: string[];
  }> {
    const systemPrompt = `You are a branding expert specializing in social media personas. Create compelling brand identities.

Respond with valid JSON:
{
  "brand_voice": "Description of brand voice and personality",
  "visual_style": "Visual aesthetic recommendations",
  "content_tone": "Tone for content (professional, casual, edgy, etc.)",
  "unique_selling_proposition": "What makes this brand unique",
  "name_suggestions": ["name1", "name2", "name3", "name4", "name5"],
  "tagline_options": ["tagline1", "tagline2", "tagline3"]
}`;

    const userPrompt = `Create a brand identity for:
Niche: ${niche}
Platform: ${platform}

Make it memorable, trustworthy, and appealing to the target audience.`;

    const response = await this.getAIResponse(systemPrompt, userPrompt);
    const brand = this.parseJSON<{
      brand_voice: string;
      visual_style: string;
      content_tone: string;
      unique_selling_proposition: string;
      name_suggestions: string[];
      tagline_options: string[];
    }>(response);

    return brand || {
      brand_voice: "Professional yet approachable",
      visual_style: "Clean, modern, with bold accents",
      content_tone: "Educational and engaging",
      unique_selling_proposition: "Expert insights delivered in an accessible way",
      name_suggestions: [`${niche} Pro`, `${niche} Daily`, `The ${niche} Expert`],
      tagline_options: ["Your daily dose of insights", "Master your craft", "Learn, grow, succeed"],
    };
  }
}

export const aiDecisionService = new AIDecisionService();
