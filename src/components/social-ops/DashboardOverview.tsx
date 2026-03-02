"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { useAgentOrchestration } from "@/hooks/use-agent-orchestration";
import { PlatformSelectionModal } from "./PlatformSelectionModal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Users,
  TrendingUp,
  Activity,
  Zap,
  Play,
  CheckCircle2,
  Clock,
  Youtube,
  Instagram,
  Twitter,
  Music2,
  Bot,
  Shield,
  RefreshCw,
  Power,
  Link2,
  Unlink,
  ExternalLink,
  Sparkles,
  Brain,
  StopCircle,
  Loader2,
  Settings,
  AlertTriangle,
  Copy,
  Check,
  Send,
} from "lucide-react";
import { useState, useEffect } from "react";
import type { Platform, AgentType, PlatformConnection } from "@/types/social-ops";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  trend?: { value: number; label: string };
  color?: string;
}

function KPICard({ title, value, subtitle, icon: Icon, trend, color = "purple" }: KPICardProps) {
  const colorClasses: Record<string, string> = {
    purple: "from-purple-500/20 to-purple-600/10 border-purple-500/20",
    cyan: "from-cyan-500/20 to-cyan-600/10 border-cyan-500/20",
    emerald: "from-emerald-500/20 to-emerald-600/10 border-emerald-500/20",
    orange: "from-orange-500/20 to-orange-600/10 border-orange-500/20",
  };

  return (
    <Card className={`bg-gradient-to-br ${colorClasses[color]} border`}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="pb-4">
        <div className="text-2xl font-bold">{value}</div>
        {(subtitle || trend) && (
          <div className="flex items-center gap-2 mt-1">
            {trend && (
              <span className={`text-xs ${trend.value >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {trend.value >= 0 ? "+" : ""}
                {trend.value}% {trend.label}
              </span>
            )}
            {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const platformIcons: Record<Platform, React.ElementType> = {
  youtube: Youtube,
  tiktok: Music2,
  instagram: Instagram,
  x: Twitter,
};

const PLATFORM_CONFIG: Record<Platform, { name: string; color: string; setupUrl: string }> = {
  youtube: { name: "YouTube", color: "text-red-500", setupUrl: "https://console.cloud.google.com/apis/credentials" },
  tiktok: { name: "TikTok", color: "text-pink-500", setupUrl: "https://developers.tiktok.com/apps" },
  instagram: { name: "Instagram", color: "text-purple-500", setupUrl: "https://developers.facebook.com/apps" },
  x: { name: "X (Twitter)", color: "text-blue-400", setupUrl: "https://developer.twitter.com/en/portal/dashboard" },
};

const AGENT_INFO: Record<AgentType, { name: string; description: string; icon: React.ElementType }> = {
  RESEARCHER: { name: "Researcher", description: "Niche discovery & scoring", icon: Bot },
  CREATOR_UPLOADER: { name: "Creator", description: "Content & account creation", icon: Zap },
  MANAGER: { name: "Manager", description: "Approvals & compliance", icon: Shield },
  REPAIR_ENGINEER: { name: "Repair", description: "Issue detection & fixes", icon: RefreshCw },
};

export function DashboardOverview() {
  const {
    accounts,
    nicheCandidates,
    events,
    agentStatuses,
    issues,
    config,
    platformConnections,
    contentIdeas,
    setActiveTab,
    addEvent,
    updateAgentStatus,
    toggleAgentEnabled,
    connectPlatform,
    disconnectPlatform,
  } = useSocialOpsStore();

  const { runAutonomousCycle, stopWorkflow, triggerAgent, isAgentEnabled } = useAgentOrchestration();

  const [isRunningAgent, setIsRunningAgent] = useState<string | null>(null);
  const [showPlatformModal, setShowPlatformModal] = useState(false);
  const [connectingPlatform, setConnectingPlatform] = useState<Platform | null>(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [setupPlatform, setSetupPlatform] = useState<Platform | null>(null);
  const [oauthStatus, setOauthStatus] = useState<Record<string, { configured: boolean; redirectUri: string }>>({});
  const [copied, setCopied] = useState<string | null>(null);

  const activeAccounts = accounts.filter((a) => a.status === "ACTIVE").length;
  const approvedNiches = nicheCandidates.filter((n) => n.mvp_recommendation);
  const unresolvedIssues = issues.filter((i) => i.status !== "RESOLVED").length;
  const connectedCount = platformConnections.filter((p) => p.connected).length;

  // Fetch OAuth status on mount
  useEffect(() => {
    fetchOAuthStatus();
  }, []);

  // Handle OAuth callback from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("oauth_success");
    const platform = params.get("platform") as Platform;
    const connectionStr = params.get("connection");
    const error = params.get("oauth_error");

    if (success === "true" && platform && connectionStr) {
      try {
        const connection = JSON.parse(decodeURIComponent(connectionStr)) as PlatformConnection;
        connectPlatform(platform, connection);
        addEvent(
          createEvent("ACCOUNT_CREATED", `Connected your ${PLATFORM_CONFIG[platform]?.name} account: ${connection.account_name}`, {
            platform,
            severity: "SUCCESS",
          })
        );
        window.history.replaceState({}, "", window.location.pathname);
      } catch (e) {
        console.error("Failed to parse connection data:", e);
      }
    }

    if (error && platform) {
      addEvent(
        createEvent("WORKFLOW_FAILURE", `Failed to connect ${platform}: ${decodeURIComponent(error)}`, {
          platform,
          severity: "ERROR",
        })
      );
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [connectPlatform, addEvent]);

  const fetchOAuthStatus = async () => {
    try {
      const response = await fetch("/api/platform-connect");
      const data = await response.json();
      if (data.platforms) {
        const statusMap: Record<string, { configured: boolean; redirectUri: string }> = {};
        data.platforms.forEach((p: { platform: string; configured: boolean; redirectUri: string }) => {
          statusMap[p.platform] = { configured: p.configured, redirectUri: p.redirectUri };
        });
        setOauthStatus(statusMap);
      }
    } catch (error) {
      console.error("Failed to fetch OAuth status:", error);
    }
  };

  const handleStartWorkflow = async (platforms: Platform[]) => {
    setIsRunningAgent("workflow");
    await runAutonomousCycle(platforms, true);
    setIsRunningAgent(null);
  };

  const handleStopWorkflow = () => {
    stopWorkflow();
    setIsRunningAgent(null);
  };

  const handleQuickAction = async (action: string) => {
    setIsRunningAgent(action);

    switch (action) {
      case "research":
        updateAgentStatus("RESEARCHER", "RUNNING", "Generating niche candidates...");
        addEvent(createEvent("AGENT_TRIGGERED", "RESEARCHER agent started manually", { severity: "INFO" }));
        await triggerAgent("RESEARCHER", { platforms: config.platforms_active });
        break;
      case "run_manager":
        if (nicheCandidates.length > 0) {
          updateAgentStatus("MANAGER", "RUNNING", "Processing approvals...");
          addEvent(createEvent("AGENT_TRIGGERED", "MANAGER agent started manually", { severity: "INFO" }));
          await triggerAgent("MANAGER", { useAI: true });
        }
        break;
      case "run_creator":
        if (approvedNiches.length > 0) {
          updateAgentStatus("CREATOR_UPLOADER", "RUNNING", "Creating content...");
          addEvent(createEvent("AGENT_TRIGGERED", "CREATOR_UPLOADER agent started manually", { severity: "INFO" }));
          await triggerAgent("CREATOR_UPLOADER", { useAI: true });
        }
        break;
      case "health_check":
        updateAgentStatus("REPAIR_ENGINEER", "RUNNING", "Running system health check...");
        addEvent(createEvent("AGENT_TRIGGERED", "REPAIR_ENGINEER agent started manually", { severity: "INFO" }));
        await triggerAgent("REPAIR_ENGINEER");
        break;
    }

    setTimeout(() => setIsRunningAgent(null), 500);
  };

  // Connect platform - initiate real OAuth
  const handleConnectPlatform = async (platform: Platform) => {
    setConnectingPlatform(platform);

    try {
      const response = await fetch("/api/platform-connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, action: "connect" }),
      });

      const data = await response.json();

      if (data.success && data.authUrl) {
        // Redirect to OAuth provider (real login)
        window.location.href = data.authUrl;
        return;
      }

      if (!data.success && data.error === "OAuth not configured") {
        // Show setup instructions
        setSetupPlatform(platform);
        setShowSetupModal(true);
      }
    } catch (error) {
      console.error("Connection error:", error);
      addEvent(
        createEvent("WORKFLOW_FAILURE", `Failed to connect ${platform}`, { platform, severity: "ERROR" })
      );
    } finally {
      setConnectingPlatform(null);
    }
  };

  const handleDisconnectPlatform = (platform: Platform) => {
    disconnectPlatform(platform);
    addEvent(
      createEvent("ACCOUNT_PAUSED", `Disconnected ${platform} account`, { platform, severity: "WARNING" })
    );
  };

  const handleToggleAgent = (agentType: AgentType) => {
    toggleAgentEnabled(agentType);
    const isEnabled = config.agents_enabled[agentType];
    addEvent(
      createEvent("CONFIG_CHANGED", `${agentType} agent ${isEnabled ? "disabled" : "enabled"}`, {
        severity: isEnabled ? "WARNING" : "SUCCESS",
      })
    );
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const recentEvents = events.slice(0, 5);

  return (
    <div className="space-y-6 max-w-full">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          title="Active Accounts"
          value={activeAccounts}
          subtitle={`${accounts.length} total`}
          icon={Users}
          trend={{ value: accounts.length > 0 ? 12 : 0, label: "mo" }}
          color="purple"
        />
        <KPICard title="Connected" value={connectedCount} subtitle="of 4 platforms" icon={Link2} color="cyan" />
        <KPICard
          title="Niches"
          value={approvedNiches.length}
          subtitle={`${nicheCandidates.length} found`}
          icon={TrendingUp}
          color="emerald"
        />
        <KPICard
          title="Health"
          value={unresolvedIssues === 0 ? "OK" : `${unresolvedIssues}`}
          subtitle={unresolvedIssues === 0 ? "No issues" : "Issues found"}
          icon={Activity}
          color={unresolvedIssues === 0 ? "emerald" : "orange"}
        />
      </div>

      {/* Connect Your Real Accounts */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Link2 className="h-4 w-4" />
            Connect Your Real Accounts
          </CardTitle>
          <CardDescription>Click Connect to log in with your real social media accounts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(PLATFORM_CONFIG) as Platform[]).map((platform) => {
              const platformConfig = PLATFORM_CONFIG[platform];
              const Icon = platformIcons[platform];
              const connection = platformConnections.find((p) => p.platform === platform);
              const isConnected = connection?.connected;
              const isConnecting = connectingPlatform === platform;
              const isConfigured = oauthStatus[platform]?.configured;

              return (
                <div
                  key={platform}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    isConnected ? "border-emerald-500/30 bg-emerald-500/5" : "border-border"
                  }`}
                >
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className={`p-2 rounded-full ${isConnected ? "bg-emerald-500/20" : "bg-muted"}`}>
                      <Icon className={`h-5 w-5 ${isConnected ? platformConfig.color : "text-muted-foreground"}`} />
                    </div>
                    <p className="font-medium text-sm">{platformConfig.name}</p>
                    {isConnected ? (
                      <>
                        <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-400">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          {connection.account_name}
                        </Badge>
                        <div className="flex gap-1 w-full mt-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => connection.profile_url && window.open(connection.profile_url, "_blank")}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-red-400"
                            onClick={() => handleDisconnectPlatform(platform)}
                          >
                            <Unlink className="h-3 w-3" />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        {!isConfigured && (
                          <Badge variant="outline" className="text-[10px] border-yellow-500 text-yellow-400">
                            <Settings className="h-3 w-3 mr-1" />
                            Setup Required
                          </Badge>
                        )}
                        <Button
                          size="sm"
                          className="w-full h-8 text-xs"
                          onClick={() => handleConnectPlatform(platform)}
                          disabled={isConnecting}
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3 w-3 mr-1" />
                              Connect
                            </>
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Mode Banner */}
      <Card className="bg-gradient-to-r from-purple-500/10 to-cyan-500/10 border-purple-500/20">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
              <Brain className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="font-medium flex items-center gap-2">
                AI-Powered Workflow
                <Badge className="bg-purple-500/20 text-purple-300">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              </p>
              <p className="text-sm text-muted-foreground">
                AI evaluates niches, creates content strategy, and manages approvals
              </p>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            {isRunningAgent === "workflow" ? (
              <Button variant="destructive" onClick={handleStopWorkflow} className="w-full sm:w-auto">
                <StopCircle className="h-4 w-4 mr-2" />
                Stop
              </Button>
            ) : (
              <Button onClick={() => setShowPlatformModal(true)} className="w-full sm:w-auto">
                <Play className="h-4 w-4 mr-2" />
                Start AI Workflow
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Agent Status */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="h-4 w-4" />
            Agent Status
            <Badge variant="outline">{agentStatuses.filter((a) => a.enabled).length}/4 ON</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {agentStatuses.map((agent) => {
              const info = AGENT_INFO[agent.type];
              const Icon = info.icon;
              const isEnabled = isAgentEnabled(agent.type);

              return (
                <div
                  key={agent.type}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    isEnabled ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-muted/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded ${isEnabled ? "bg-emerald-500/20" : "bg-muted"}`}>
                        <Icon className={`h-4 w-4 ${isEnabled ? "text-emerald-400" : "text-muted-foreground"}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{info.name}</p>
                        <Badge
                          variant="outline"
                          className={`text-[9px] ${
                            agent.status === "RUNNING"
                              ? "border-yellow-500 text-yellow-400"
                              : agent.status === "ERROR"
                              ? "border-red-500 text-red-400"
                              : "border-gray-500"
                          }`}
                        >
                          {agent.status}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant={isEnabled ? "destructive" : "default"}
                      size="sm"
                      className="h-7 text-xs px-2"
                      onClick={() => handleToggleAgent(agent.type)}
                    >
                      <Power className="h-3 w-3 mr-1" />
                      {isEnabled ? "Off" : "On"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Manual Controls</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            <Button
              size="sm"
              className="h-9 justify-start"
              onClick={() => handleQuickAction("research")}
              disabled={isRunningAgent !== null || !isAgentEnabled("RESEARCHER")}
            >
              <Bot className="h-4 w-4 mr-2" />
              Research
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 justify-start"
              onClick={() => handleQuickAction("run_manager")}
              disabled={isRunningAgent !== null || !isAgentEnabled("MANAGER") || nicheCandidates.length === 0}
            >
              <Shield className="h-4 w-4 mr-2" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 justify-start"
              onClick={() => handleQuickAction("run_creator")}
              disabled={isRunningAgent !== null || !isAgentEnabled("CREATOR_UPLOADER") || approvedNiches.length === 0}
            >
              <Zap className="h-4 w-4 mr-2" />
              Create
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9 justify-start"
              onClick={() => handleQuickAction("health_check")}
              disabled={isRunningAgent !== null || !isAgentEnabled("REPAIR_ENGINEER")}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Health
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Publish Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="h-4 w-4" />
              Quick Publish
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("content")}>
              View All Content
            </Button>
          </div>
          <CardDescription>
            Publish your generated content to connected platforms
          </CardDescription>
        </CardHeader>
        <CardContent>
          {contentIdeas.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <Sparkles className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p className="text-sm mb-2">No content generated yet</p>
              <Button size="sm" onClick={() => setActiveTab("content")}>
                Generate Content
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {contentIdeas.slice(0, 3).map((idea) => (
                <div key={idea.id} className="flex items-center justify-between p-2 rounded bg-muted/30 border">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{idea.title}</p>
                    <p className="text-xs text-muted-foreground">{idea.format} • {idea.estimated_engagement} Engagement</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setActiveTab("content")}
                    disabled={connectedCount === 0}
                  >
                    <Send className="h-3 w-3 mr-1" />
                    Publish
                  </Button>
                </div>
              ))}
              {contentIdeas.length > 3 && (
                <p className="text-xs text-center text-muted-foreground pt-2">
                  +{contentIdeas.length - 3} more content ideas
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Events */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("events")}>
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentEvents.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <Clock className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No events yet. Start a workflow to see activity.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentEvents.map((event) => (
                <div key={event.id} className="flex items-center gap-2 p-2 rounded hover:bg-muted/50">
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      event.severity === "SUCCESS"
                        ? "bg-emerald-500"
                        : event.severity === "WARNING"
                        ? "bg-yellow-500"
                        : event.severity === "ERROR"
                        ? "bg-red-500"
                        : "bg-blue-500"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{event.summary}</p>
                    <p className="text-xs text-muted-foreground">{new Date(event.timestamp).toLocaleTimeString()}</p>
                  </div>
                  {event.platform && (
                    <Badge variant="outline" className="text-[10px] capitalize shrink-0">
                      {event.platform}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Platform Selection Modal */}
      <PlatformSelectionModal
        open={showPlatformModal}
        onOpenChange={setShowPlatformModal}
        onStartWorkflow={handleStartWorkflow}
        isRunning={isRunningAgent === "workflow"}
      />

      {/* OAuth Setup Modal */}
      <Dialog open={showSetupModal} onOpenChange={setShowSetupModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              OAuth Setup Required
            </DialogTitle>
            <DialogDescription>
              To connect your real {setupPlatform && PLATFORM_CONFIG[setupPlatform]?.name} account, you need to create
              an OAuth application first.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-sm font-medium mb-2">Step 1: Create OAuth App</p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setupPlatform && window.open(PLATFORM_CONFIG[setupPlatform]?.setupUrl, "_blank")}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open {setupPlatform && PLATFORM_CONFIG[setupPlatform]?.name} Developer Portal
              </Button>
            </div>

            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-sm font-medium mb-2">Step 2: Add this Redirect URI</p>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-background px-2 py-1 rounded flex-1 break-all">
                  {setupPlatform && oauthStatus[setupPlatform]?.redirectUri}
                </code>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setupPlatform &&
                    copyToClipboard(oauthStatus[setupPlatform]?.redirectUri || "", "redirect")
                  }
                >
                  {copied === "redirect" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-sm font-medium mb-2">Step 3: Add to .env.local</p>
              <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
                {setupPlatform && `${setupPlatform.toUpperCase()}_CLIENT_ID="your-client-id"
${setupPlatform.toUpperCase()}_CLIENT_SECRET="your-client-secret"
${setupPlatform.toUpperCase()}_REDIRECT_URI="${oauthStatus[setupPlatform]?.redirectUri}"`}
              </pre>
              <Button
                size="sm"
                variant="ghost"
                className="mt-2"
                onClick={() =>
                  setupPlatform &&
                  copyToClipboard(
                    `${setupPlatform.toUpperCase()}_CLIENT_ID="your-client-id"\n${setupPlatform.toUpperCase()}_CLIENT_SECRET="your-client-secret"\n${setupPlatform.toUpperCase()}_REDIRECT_URI="${oauthStatus[setupPlatform]?.redirectUri}"`,
                    "env"
                  )
                }
              >
                {copied === "env" ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied === "env" ? "Copied!" : "Copy All"}
              </Button>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSetupModal(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setShowSetupModal(false);
                  fetchOAuthStatus();
                }}
              >
                I&apos;ve Added Credentials
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
