// SOCIAL OPS v4 - Type Definitions

// Dashboard Configuration
export interface DashboardConfig {
  agents_enabled: {
    RESEARCHER: boolean;
    CREATOR_UPLOADER: boolean;
    MANAGER: boolean;
    REPAIR_ENGINEER: boolean;
  };
  autonomy_mode: "FULLY_AUTONOMOUS" | "SEMI_AUTOMATIC" | "FULLY_MANUAL";
  platforms_allowed: Platform[];
  platforms_active: Platform[];
  approval_mode: "AUTO" | "MANUAL";
  posting_mode: "SCHEDULE" | "IMMEDIATE";
  risk_tolerance: "LOW" | "MEDIUM" | "HIGH";
  daily_post_caps: Record<Platform, number>;
  monetization_constraints: MonetizationConstraints;
}

export type Platform = "youtube" | "tiktok" | "instagram" | "x";

export interface PlatformConnection {
  platform: Platform;
  connected: boolean;
  account_id?: string;
  account_name?: string;
  profile_url?: string;
  avatar_url?: string;
  connected_at?: string;
  access_token?: string;
  refresh_token?: string;
  token_expires_at?: string;
}

export interface MonetizationConstraints {
  allow_affiliates: boolean;
  allow_sponsorships: boolean;
  allow_ads: boolean;
  allow_digital_products: boolean;
  allow_services: boolean;
  allow_high_risk_experiments: boolean;
}

// Account Profile
export interface AccountProfile {
  id: string;
  platform: Platform;
  account_name: string;
  assigned_niche: string;
  target_audience: string;
  positioning_angle: string;
  monetization_model: string;
  status: "ACTIVE" | "PAUSED";
  created_at: string;
  brand_kit?: BrandKit;
  revenue_model?: RevenueProjection;
}

// Niche Analysis
export interface NicheCandidate {
  id: string;
  name: string;
  description: string;
  platform: Platform;
  scores: NicheScores;
  probability_index: number;
  mvp_recommendation: boolean;
  validation_plan?: ValidationPlan;
  content_ideas?: ContentIdea[];
  production_briefs?: ProductionBrief[];
}

export interface NicheScores {
  demand: number; // 1-10
  competition: number; // 1-10 (lower is better for competition)
  content_velocity: number; // 1-10
  monetization_depth: number; // 1-10
  platform_fit: number; // 1-10
  sustainability: number; // 1-10
  scalability: number; // 1-10
  compliance_risk: number; // 1-10 (lower is better)
}

export interface ValidationPlan {
  duration_days: number;
  milestones: ValidationMilestone[];
  success_criteria: string[];
  metrics_to_track: string[];
}

export interface ValidationMilestone {
  day: number;
  goal: string;
  metric: string;
  target: string;
}

// Content
export interface ContentIdea {
  id: string;
  title: string;
  description: string;
  format: string;
  hook: string;
  estimated_engagement: string;
  niche: string;
}

export interface ProductionBrief {
  id: string;
  title: string;
  format: string;
  duration: string;
  script_outline: string;
  key_points: string[];
  call_to_action: string;
  disclosure_required: boolean;
  niche: string;
}

// Brand Kit
export interface BrandKit {
  id: string;
  account_id: string;
  name_options: BrandNameOptions;
  handle_variations: string[];
  taglines: string[];
  bios: BrandBios;
  positioning_statement: string;
  voice_style_guide: string;
  content_pillars: string[];
  visual_identity: VisualIdentity;
}

export interface BrandNameOptions {
  professional: string[];
  trendy: string[];
  edgy: string[];
}

export interface BrandBios {
  short: string;
  medium: string;
  keyword_optimized: string;
}

export interface VisualIdentity {
  color_palette: string[];
  typography: string;
  mood_board_description: string;
  logo_direction: string;
}

// Revenue Projection
export interface RevenueProjection {
  id: string;
  account_id: string;
  monthly_views: number;
  scenarios: RevenueScenarios;
  assumptions: RevenueAssumptions;
  last_updated: string;
}

export interface RevenueScenarios {
  conservative: RevenueBreakdown;
  base: RevenueBreakdown;
  aggressive: RevenueBreakdown;
}

export interface RevenueBreakdown {
  ad_revenue: number;
  affiliate_revenue: number;
  sponsor_revenue: number;
  product_revenue: number;
  service_revenue: number;
  total: number;
}

export interface RevenueAssumptions {
  posting_frequency: number;
  avg_views: number;
  ctr_to_link: number;
  conversion_rate: number;
  aov_usd: number;
  affiliate_commission_rate: number;
  rpm_usd: number;
  sponsor_cpm_usd: number;
  product_conversion_rate: number;
  product_price_usd: number;
  service_lead_rate: number;
  service_close_rate: number;
  service_avg_ticket_usd: number;
}

// Events
export interface SystemEvent {
  id: string;
  type: EventType;
  timestamp: string;
  platform?: Platform;
  account_name?: string;
  assigned_niche?: string;
  summary: string;
  details?: Record<string, unknown>;
  next_action?: string;
  severity: "INFO" | "WARNING" | "ERROR" | "SUCCESS";
}

export type EventType =
  | "NICHE_PROPOSAL"
  | "NICHE_APPROVAL"
  | "NICHE_REJECTION"
  | "BRAND_KIT_CREATED"
  | "REVENUE_MODEL_INITIALIZED"
  | "CONTENT_IDEA_GENERATED"
  | "PRODUCTION_BRIEF_CREATED"
  | "NICHE_VIOLATION_DETECTED"
  | "DRIFT_DETECTED"
  | "WORKFLOW_FAILURE"
  | "MONETIZATION_MISMATCH"
  | "FIX_APPLIED"
  | "ACCOUNT_CREATED"
  | "ACCOUNT_PAUSED"
  | "ACCOUNT_ACTIVATED"
  | "CONFIG_CHANGED"
  | "AGENT_TRIGGERED";

// Agent Types
export type AgentType = "RESEARCHER" | "CREATOR_UPLOADER" | "MANAGER" | "REPAIR_ENGINEER";

export interface AgentStatus {
  type: AgentType;
  enabled: boolean;
  status: "IDLE" | "RUNNING" | "COMPLETED" | "ERROR";
  last_run?: string;
  current_task?: string;
}

// Issue Detection
export interface DetectedIssue {
  id: string;
  type: "NICHE_DRIFT" | "WORKFLOW_FAILURE" | "MONETIZATION_MISMATCH";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  root_cause: string;
  recommended_fix: string;
  status: "DETECTED" | "IN_PROGRESS" | "RESOLVED";
  detected_at: string;
}

// Published Content
export interface PublishedContent {
  id: string;
  platform: Platform;
  content_type: "idea" | "brief";
  original_id: string;
  title: string;
  description: string;
  post_id?: string;
  post_url?: string;
  status: "published" | "scheduled" | "failed";
  published_at?: string;
  scheduled_for?: string;
  simulated: boolean;
}
