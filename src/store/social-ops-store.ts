import { create } from "zustand";
import {
  DashboardConfig,
  AccountProfile,
  NicheCandidate,
  SystemEvent,
  AgentStatus,
  AgentType,
  Platform,
  BrandKit,
  RevenueProjection,
  ContentIdea,
  ProductionBrief,
  DetectedIssue,
  PlatformConnection,
  PublishedContent,
} from "@/types/social-ops";

// Default Dashboard Configuration
const DEFAULT_CONFIG: DashboardConfig = {
  agents_enabled: {
    RESEARCHER: true,
    CREATOR_UPLOADER: true,
    MANAGER: true,
    REPAIR_ENGINEER: true,
  },
  autonomy_mode: "FULLY_AUTONOMOUS",
  platforms_allowed: ["youtube", "tiktok", "instagram", "x"],
  platforms_active: ["youtube"],
  approval_mode: "AUTO",
  posting_mode: "SCHEDULE",
  risk_tolerance: "LOW",
  daily_post_caps: {
    youtube: 2,
    tiktok: 3,
    instagram: 2,
    x: 6,
  },
  monetization_constraints: {
    allow_affiliates: true,
    allow_sponsorships: true,
    allow_ads: true,
    allow_digital_products: true,
    allow_services: true,
    allow_high_risk_experiments: false,
  },
};

// Default Agent Statuses - synced with DEFAULT_CONFIG.agents_enabled
const DEFAULT_AGENT_STATUSES: AgentStatus[] = [
  { type: "RESEARCHER", enabled: DEFAULT_CONFIG.agents_enabled.RESEARCHER, status: "IDLE" },
  { type: "CREATOR_UPLOADER", enabled: DEFAULT_CONFIG.agents_enabled.CREATOR_UPLOADER, status: "IDLE" },
  { type: "MANAGER", enabled: DEFAULT_CONFIG.agents_enabled.MANAGER, status: "IDLE" },
  { type: "REPAIR_ENGINEER", enabled: DEFAULT_CONFIG.agents_enabled.REPAIR_ENGINEER, status: "IDLE" },
];

// Default Platform Connections
const DEFAULT_PLATFORM_CONNECTIONS: PlatformConnection[] = [
  { platform: "youtube", connected: false },
  { platform: "tiktok", connected: false },
  { platform: "instagram", connected: false },
  { platform: "x", connected: false },
];

interface SocialOpsState {
  // Configuration
  config: DashboardConfig;
  updateConfig: (config: Partial<DashboardConfig>) => void;

  // Platform Connections (Real Accounts)
  platformConnections: PlatformConnection[];
  connectPlatform: (platform: Platform, connection: Partial<PlatformConnection>) => void;
  disconnectPlatform: (platform: Platform) => void;

  // Accounts
  accounts: AccountProfile[];
  selectedAccount: AccountProfile | null;
  addAccount: (account: AccountProfile) => void;
  updateAccount: (id: string, updates: Partial<AccountProfile>) => void;
  selectAccount: (account: AccountProfile | null) => void;
  deleteAccount: (id: string) => void;

  // Niche Analysis
  nicheCandidates: NicheCandidate[];
  selectedNiche: NicheCandidate | null;
  setNicheCandidates: (candidates: NicheCandidate[]) => void;
  selectNiche: (niche: NicheCandidate | null) => void;
  approveNiche: (nicheId: string) => void;
  rejectNiche: (nicheId: string) => void;

  // Brand Kits
  brandKits: BrandKit[];
  setBrandKit: (accountId: string, brandKit: BrandKit) => void;

  // Revenue Projections
  revenueProjections: RevenueProjection[];
  setRevenueProjection: (accountId: string, projection: RevenueProjection) => void;

  // Content Ideas
  contentIdeas: ContentIdea[];
  setContentIdeas: (ideas: ContentIdea[]) => void;

  // Production Briefs
  productionBriefs: ProductionBrief[];
  setProductionBriefs: (briefs: ProductionBrief[]) => void;

  // Events
  events: SystemEvent[];
  addEvent: (event: SystemEvent) => void;
  clearEvents: () => void;

  // Agent Statuses
  agentStatuses: AgentStatus[];
  updateAgentStatus: (type: AgentType, status: AgentStatus["status"], task?: string) => void;
  toggleAgentEnabled: (type: AgentType) => void;
  setAgentEnabled: (type: AgentType, enabled: boolean) => void;

  // Issues
  issues: DetectedIssue[];
  addIssue: (issue: DetectedIssue) => void;
  resolveIssue: (id: string) => void;

  // Published Content
  publishedContent: PublishedContent[];
  addPublishedContent: (content: PublishedContent) => void;

  // UI State
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  nextAction: string | null;
  setNextAction: (action: string | null) => void;

  // Account Dialog State
  isAccountDialogOpen: boolean;
  openAccountDialog: (prefillData?: { platform?: Platform; niche?: string; accountName?: string }) => void;
  closeAccountDialog: () => void;
  accountDialogPrefill: { platform?: Platform; niche?: string; accountName?: string } | null;
}

export const useSocialOpsStore = create<SocialOpsState>((set) => ({
  // Configuration
  config: DEFAULT_CONFIG,
  updateConfig: (updates) =>
    set((state) => ({
      config: { ...state.config, ...updates },
    })),

  // Platform Connections
  platformConnections: DEFAULT_PLATFORM_CONNECTIONS,
  connectPlatform: (platform, connection) =>
    set((state) => ({
      platformConnections: state.platformConnections.map((pc) =>
        pc.platform === platform
          ? { ...pc, ...connection, connected: true, connected_at: new Date().toISOString() }
          : pc
      ),
    })),
  disconnectPlatform: (platform) =>
    set((state) => ({
      platformConnections: state.platformConnections.map((pc) =>
        pc.platform === platform
          ? { platform, connected: false }
          : pc
      ),
    })),

  // Accounts
  accounts: [],
  selectedAccount: null,
  addAccount: (account) =>
    set((state) => ({
      accounts: [...state.accounts, account],
    })),
  updateAccount: (id, updates) =>
    set((state) => ({
      accounts: state.accounts.map((acc) =>
        acc.id === id ? { ...acc, ...updates } : acc
      ),
      selectedAccount:
        state.selectedAccount?.id === id
          ? { ...state.selectedAccount, ...updates }
          : state.selectedAccount,
    })),
  selectAccount: (account) => set({ selectedAccount: account }),
  deleteAccount: (id) =>
    set((state) => ({
      accounts: state.accounts.filter((acc) => acc.id !== id),
      selectedAccount:
        state.selectedAccount?.id === id ? null : state.selectedAccount,
    })),

  // Niche Analysis
  nicheCandidates: [],
  selectedNiche: null,
  setNicheCandidates: (candidates) => set({ nicheCandidates: candidates }),
  selectNiche: (niche) => set({ selectedNiche: niche }),
  approveNiche: (nicheId) =>
    set((state) => ({
      nicheCandidates: state.nicheCandidates.map((n) =>
        n.id === nicheId ? { ...n, mvp_recommendation: true } : n
      ),
    })),
  rejectNiche: (nicheId) =>
    set((state) => ({
      nicheCandidates: state.nicheCandidates.filter((n) => n.id !== nicheId),
    })),

  // Brand Kits
  brandKits: [],
  setBrandKit: (accountId, brandKit) =>
    set((state) => {
      const existingIndex = state.brandKits.findIndex(
        (bk) => bk.account_id === accountId
      );
      if (existingIndex >= 0) {
        const newKits = [...state.brandKits];
        newKits[existingIndex] = brandKit;
        return { brandKits: newKits };
      }
      return { brandKits: [...state.brandKits, brandKit] };
    }),

  // Revenue Projections
  revenueProjections: [],
  setRevenueProjection: (accountId, projection) =>
    set((state) => {
      const existingIndex = state.revenueProjections.findIndex(
        (rp) => rp.account_id === accountId
      );
      if (existingIndex >= 0) {
        const newProjections = [...state.revenueProjections];
        newProjections[existingIndex] = projection;
        return { revenueProjections: newProjections };
      }
      return { revenueProjections: [...state.revenueProjections, projection] };
    }),

  // Content Ideas
  contentIdeas: [],
  setContentIdeas: (ideas) => set({ contentIdeas: ideas }),

  // Production Briefs
  productionBriefs: [],
  setProductionBriefs: (briefs) => set({ productionBriefs: briefs }),

  // Events
  events: [],
  addEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events].slice(0, 100), // Keep last 100 events
    })),
  clearEvents: () => set({ events: [] }),

  // Agent Statuses
  agentStatuses: DEFAULT_AGENT_STATUSES,
  updateAgentStatus: (type, status, task) =>
    set((state) => ({
      agentStatuses: state.agentStatuses.map((agent) =>
        agent.type === type
          ? {
              ...agent,
              status,
              last_run: status === "COMPLETED" ? new Date().toISOString() : agent.last_run,
              current_task: task,
            }
          : agent
      ),
    })),
  toggleAgentEnabled: (type) =>
    set((state) => {
      const newEnabled = !state.agentStatuses.find((a) => a.type === type)?.enabled;
      return {
        agentStatuses: state.agentStatuses.map((agent) =>
          agent.type === type ? { ...agent, enabled: newEnabled } : agent
        ),
        config: {
          ...state.config,
          agents_enabled: {
            ...state.config.agents_enabled,
            [type]: newEnabled,
          },
        },
      };
    }),
  setAgentEnabled: (type, enabled) =>
    set((state) => ({
      agentStatuses: state.agentStatuses.map((agent) =>
        agent.type === type ? { ...agent, enabled } : agent
      ),
      config: {
        ...state.config,
        agents_enabled: {
          ...state.config.agents_enabled,
          [type]: enabled,
        },
      },
    })),

  // Issues
  issues: [],
  addIssue: (issue) =>
    set((state) => ({
      issues: [issue, ...state.issues],
    })),
  resolveIssue: (id) =>
    set((state) => ({
      issues: state.issues.map((issue) =>
        issue.id === id ? { ...issue, status: "RESOLVED" } : issue
      ),
    })),

  // Published Content
  publishedContent: [],
  addPublishedContent: (content) =>
    set((state) => ({
      publishedContent: [content, ...state.publishedContent],
    })),

  // UI State
  activeTab: "dashboard",
  setActiveTab: (tab) => set({ activeTab: tab }),
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  nextAction: null,
  setNextAction: (action) => set({ nextAction: action }),

  // Account Dialog State
  isAccountDialogOpen: false,
  accountDialogPrefill: null,
  openAccountDialog: (prefillData) => set({ isAccountDialogOpen: true, accountDialogPrefill: prefillData || null }),
  closeAccountDialog: () => set({ isAccountDialogOpen: false, accountDialogPrefill: null }),
}));

// Helper function to generate unique IDs
export const generateId = () => Math.random().toString(36).substring(2, 15);

// Helper function to create a new event
export const createEvent = (
  type: SystemEvent["type"],
  summary: string,
  options?: {
    platform?: Platform;
    account_name?: string;
    assigned_niche?: string;
    details?: Record<string, unknown>;
    next_action?: string;
    severity?: SystemEvent["severity"];
  }
): SystemEvent => ({
  id: generateId(),
  type,
  timestamp: new Date().toISOString(),
  summary,
  ...options,
  severity: options?.severity || "INFO",
});
