"use client";

import { useSocialOpsStore, createEvent } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Settings,
  Shield,
  Zap,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bot,
  Workflow,
  Link2,
  Unlink,
  ExternalLink,
  Youtube,
  Instagram,
  Twitter,
  Music2,
  RefreshCw,
  Copy,
  Check,
  X,
  Info,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import type { Platform, AgentType, PlatformConnection } from "@/types/social-ops";

const AGENT_INFO: Record<AgentType, { name: string; description: string; icon: React.ElementType }> = {
  RESEARCHER: {
    name: "Researcher",
    description: "Niche research, scoring, and validation",
    icon: Bot,
  },
  CREATOR_UPLOADER: {
    name: "Creator/Uploader",
    description: "Content creation and publishing",
    icon: Zap,
  },
  MANAGER: {
    name: "Manager",
    description: "Approvals, compliance, monetization",
    icon: Shield,
  },
  REPAIR_ENGINEER: {
    name: "Repair Engineer",
    description: "Issue detection and resolution",
    icon: RefreshCw,
  },
};

const PLATFORM_INFO: Record<Platform, { name: string; icon: React.ElementType; color: string }> = {
  youtube: { name: "YouTube", icon: Youtube, color: "text-red-500" },
  tiktok: { name: "TikTok", icon: Music2, color: "text-pink-500" },
  instagram: { name: "Instagram", icon: Instagram, color: "text-purple-500" },
  x: { name: "X (Twitter)", icon: Twitter, color: "text-blue-400" },
};

const AUTONOMY_MODES = [
  {
    value: "FULLY_AUTONOMOUS",
    label: "Fully Autonomous",
    description: "All agents run automatically. Niches auto-approve, content auto-generates.",
  },
  {
    value: "SEMI_AUTOMATIC",
    label: "Semi-Automatic",
    description: "Agents run automatically but require manual approval at key steps.",
  },
  {
    value: "FULLY_MANUAL",
    label: "Fully Manual",
    description: "All actions require manual trigger. Full control at every step.",
  },
];

interface OAuthStatus {
  platform: Platform;
  isConfigured: boolean;
  missingCredentials: string[];
}

export function SettingsPanel() {
  const {
    config,
    updateConfig,
    agentStatuses,
    toggleAgentEnabled,
    issues,
    platformConnections,
    connectPlatform,
    disconnectPlatform,
    addEvent,
  } = useSocialOpsStore();

  const [isConnecting, setIsConnecting] = useState<Platform | null>(null);
  const [copied, setCopied] = useState(false);
  const [oauthStatus, setOauthStatus] = useState<OAuthStatus[]>([]);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [selectedPlatformSetup, setSelectedPlatformSetup] = useState<Platform | null>(null);
  const [setupInstructions, setSetupInstructions] = useState<string>("");

  // Fetch OAuth status on mount
  useEffect(() => {
    fetchOAuthStatus();
  }, []);

  // Handle OAuth callback from redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get("success");
    const platform = params.get("platform") as Platform;
    const connectionStr = params.get("connection");

    if (success === "true" && platform && connectionStr) {
      try {
        const connection = JSON.parse(connectionStr) as PlatformConnection;
        connectPlatform(platform, connection);
        addEvent(createEvent("ACCOUNT_CREATED", `Connected ${platform} account successfully`, {
          platform,
          severity: "SUCCESS",
        }));
        // Clear URL params
        window.history.replaceState({}, "", window.location.pathname);
      } catch (e) {
        console.error("Failed to parse connection data:", e);
      }
    } else if (success === "false" && platform) {
      const error = params.get("error") || "Unknown error";
      addEvent(createEvent("WORKFLOW_FAILURE", `Failed to connect ${platform}: ${error}`, {
        platform,
        severity: "ERROR",
      }));
      // Clear URL params
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [connectPlatform, addEvent]);

  const fetchOAuthStatus = async () => {
    try {
      const response = await fetch("/api/oauth/connect");
      const data = await response.json();
      if (data.platforms) {
        setOauthStatus(data.platforms);
      }
    } catch (error) {
      console.error("Failed to fetch OAuth status:", error);
    }
  };

  const toggleAgent = (agentType: AgentType) => {
    // Toggle in both places for consistency
    toggleAgentEnabled(agentType);
    const currentEnabled = config.agents_enabled[agentType];
    updateConfig({
      agents_enabled: {
        ...config.agents_enabled,
        [agentType]: !currentEnabled,
      },
    });
    addEvent(createEvent("CONFIG_CHANGED", `${agentType} agent ${!currentEnabled ? "enabled" : "disabled"}`, {
      severity: !currentEnabled ? "SUCCESS" : "WARNING",
    }));
  };

  const togglePlatform = (platform: Platform) => {
    const isActive = config.platforms_active.includes(platform);
    const newActivePlatforms = isActive
      ? config.platforms_active.filter((p) => p !== platform)
      : [...config.platforms_active, platform];
    updateConfig({ platforms_active: newActivePlatforms });
    addEvent(createEvent("CONFIG_CHANGED", `Platform ${platform} ${isActive ? "deactivated" : "activated"}`, {
      platform,
      severity: "INFO",
    }));
  };

  const handleConnectPlatform = async (platform: Platform) => {
    setIsConnecting(platform);

    try {
      const response = await fetch("/api/oauth/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform }),
      });

      const data = await response.json();

      if (data.success && data.auth_url) {
        // Redirect to OAuth provider
        window.location.href = data.auth_url;
      } else if (!data.success) {
        // OAuth not configured - show setup instructions
        setSelectedPlatformSetup(platform);
        setSetupInstructions(data.setupInstructions || data.envTemplate || "");
        setShowSetupGuide(true);
        addEvent(createEvent("WORKFLOW_FAILURE", `${platform} OAuth not configured. Add credentials to .env.local`, {
          platform,
          severity: "WARNING",
        }));
      }
    } catch (error) {
      addEvent(createEvent("WORKFLOW_FAILURE", `Failed to initiate ${platform} connection`, {
        platform,
        severity: "ERROR",
      }));
    } finally {
      setIsConnecting(null);
    }
  };

  const handleDisconnectPlatform = (platform: Platform) => {
    disconnectPlatform(platform);
    addEvent(createEvent("ACCOUNT_PAUSED", `Disconnected ${platform} account`, {
      platform,
      severity: "WARNING",
    }));
  };

  const copyEnvTemplate = () => {
    const template = `# OAuth Credentials
YOUTUBE_CLIENT_ID=""
YOUTUBE_CLIENT_SECRET=""
YOUTUBE_REDIRECT_URI="http://localhost:3000/api/oauth/callback/youtube"

TIKTOK_CLIENT_ID=""
TIKTOK_CLIENT_SECRET=""
TIKTOK_REDIRECT_URI="http://localhost:3000/api/oauth/callback/tiktok"

INSTAGRAM_CLIENT_ID=""
INSTAGRAM_CLIENT_SECRET=""
INSTAGRAM_REDIRECT_URI="http://localhost:3000/api/oauth/callback/instagram"

X_CLIENT_ID=""
X_CLIENT_SECRET=""
X_REDIRECT_URI="http://localhost:3000/api/oauth/callback/x"`;

    navigator.clipboard.writeText(template);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getOAuthStatus = (platform: Platform): OAuthStatus | undefined => {
    return oauthStatus.find((s) => s.platform === platform);
  };

  const unresolvedIssues = issues.filter((i) => i.status !== "RESOLVED");

  return (
    <div className="space-y-6">
      {/* Autonomy Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Workflow className="h-4 w-4" />
            Autonomy Mode
          </CardTitle>
          <CardDescription>Control how agents operate - fully autonomous or manual control</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {AUTONOMY_MODES.map((mode) => (
              <div
                key={mode.value}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  config.autonomy_mode === mode.value
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
                onClick={() => {
                  updateConfig({ autonomy_mode: mode.value as typeof config.autonomy_mode });
                  addEvent(createEvent("CONFIG_CHANGED", `Autonomy mode changed to ${mode.label}`, {
                    severity: "INFO",
                  }));
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{mode.label}</span>
                  {config.autonomy_mode === mode.value && (
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{mode.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground">
              {config.autonomy_mode === "FULLY_AUTONOMOUS" && (
                <span className="flex items-center gap-2">
                  <Zap className="h-3 w-3" />
                  Agents will automatically research niches → approve → create content without intervention
                </span>
              )}
              {config.autonomy_mode === "SEMI_AUTOMATIC" && (
                <span className="flex items-center gap-2">
                  <Settings className="h-3 w-3" />
                  Agents will prompt for approval at: niche selection, content publishing, monetization changes
                </span>
              )}
              {config.autonomy_mode === "FULLY_MANUAL" && (
                <span className="flex items-center gap-2">
                  <Shield className="h-3 w-3" />
                  All agents wait for manual trigger. You control every step.
                </span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Agent Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="h-4 w-4" />
            Agent Controls
          </CardTitle>
          <CardDescription>Enable or disable individual agents manually</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(AGENT_INFO) as AgentType[]).map((agentType) => {
              const info = AGENT_INFO[agentType];
              const Icon = info.icon;
              const isEnabled = config.agents_enabled[agentType];
              const status = agentStatuses.find((a) => a.type === agentType);

              return (
                <div
                  key={agentType}
                  className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                    isEnabled
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-border bg-muted/30"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isEnabled ? "bg-emerald-500/20" : "bg-muted"}`}>
                      <Icon className={`h-5 w-5 ${isEnabled ? "text-emerald-400" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Label className="font-medium">{info.name}</Label>
                        {status && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              status.status === "RUNNING"
                                ? "border-yellow-500 text-yellow-400"
                                : status.status === "ERROR"
                                ? "border-red-500 text-red-400"
                                : "border-emerald-500 text-emerald-400"
                            }`}
                          >
                            {status.status}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{info.description}</p>
                    </div>
                  </div>
                  <Button
                    variant={isEnabled ? "destructive" : "default"}
                    size="sm"
                    onClick={() => toggleAgent(agentType)}
                  >
                    {isEnabled ? "Disable" : "Enable"}
                  </Button>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" />
            Disabled agents will not run even in fully autonomous mode
          </p>
        </CardContent>
      </Card>

      {/* Platform Connections (Real Accounts) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                Platform Connections
              </CardTitle>
              <CardDescription>Connect real social media accounts via OAuth</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={copyEnvTemplate}>
              {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? "Copied!" : "Copy .env Template"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* OAuth Setup Status */}
          {oauthStatus.length > 0 && !oauthStatus.every((s) => s.isConfigured) && (
            <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-amber-500 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-500">OAuth Setup Required</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Some platforms need OAuth credentials. Add them to your <code className="text-primary">.env.local</code> file.
                  </p>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto mt-1"
                    onClick={() => setShowSetupGuide(!showSetupGuide)}
                  >
                    {showSetupGuide ? "Hide" : "Show"} Setup Guide
                  </Button>
                </div>
              </div>
            </div>
          )}

          {showSetupGuide && (
            <div className="mb-4 p-4 rounded-lg bg-muted/50 border">
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                OAuth Setup Instructions
              </h4>
              <pre className="text-xs text-muted-foreground whitespace-pre-wrap bg-muted p-3 rounded overflow-auto max-h-48">
{`# Step 1: Copy .env.example to .env.local
# Step 2: Register OAuth apps on each platform:

## YouTube (Google Cloud Console)
1. Go to https://console.cloud.google.com/
2. Create project → Enable YouTube Data API v3
3. Create OAuth client ID (Web application)
4. Add redirect URI: http://localhost:3000/api/oauth/callback/youtube

## TikTok (TikTok for Developers)
1. Go to https://developers.tiktok.com/
2. Create app → Add redirect URI
3. Request permissions: user.info.basic, video.upload

## Instagram (Meta for Developers)
1. Go to https://developers.facebook.com/
2. Create app → Add Instagram Graph API
3. Add redirect URI: http://localhost:3000/api/oauth/callback/instagram

## X (Twitter Developer Portal)
1. Go to https://developer.twitter.com/
2. Create app → Enable OAuth 2.0
3. Add redirect URI: http://localhost:3000/api/oauth/callback/x`}
              </pre>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {platformConnections.map((connection) => {
              const info = PLATFORM_INFO[connection.platform];
              const Icon = info.icon;
              const isActive = config.platforms_active.includes(connection.platform);
              const oauthConfigured = getOAuthStatus(connection.platform)?.isConfigured ?? true;

              return (
                <div
                  key={connection.platform}
                  className={`p-4 rounded-lg border ${
                    connection.connected
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-border bg-muted/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${connection.connected ? "bg-emerald-500/20" : "bg-muted"}`}>
                        <Icon className={`h-5 w-5 ${connection.connected ? info.color : "text-muted-foreground"}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{info.name}</p>
                          {!oauthConfigured && !connection.connected && (
                            <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-500">
                              Setup Required
                            </Badge>
                          )}
                        </div>
                        {connection.connected ? (
                          <div className="flex items-center gap-2">
                            <p className="text-xs text-muted-foreground">{connection.account_name}</p>
                            <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-400">
                              Connected
                            </Badge>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {oauthConfigured ? "Ready to connect" : "OAuth not configured"}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {connection.connected ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => togglePlatform(connection.platform)}
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400"
                            onClick={() => handleDisconnectPlatform(connection.platform)}
                          >
                            <Unlink className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant={oauthConfigured ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleConnectPlatform(connection.platform)}
                          disabled={isConnecting === connection.platform}
                        >
                          {isConnecting === connection.platform ? (
                            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Link2 className="h-4 w-4 mr-1" />
                          )}
                          {isConnecting === connection.platform ? "Connecting..." : "Connect"}
                        </Button>
                      )}
                    </div>
                  </div>
                  {connection.connected && connection.profile_url && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <a
                        href={connection.profile_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary flex items-center gap-1 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View Profile
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Daily Post Caps */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Daily Post Caps
          </CardTitle>
          <CardDescription>Maximum posts per platform per day</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(config.daily_post_caps).map(([platform, cap]) => {
              const info = PLATFORM_INFO[platform as Platform];
              const Icon = info.icon;
              return (
                <div key={platform} className="p-3 rounded-lg bg-muted/50 text-center">
                  <Icon className={`h-4 w-4 mx-auto mb-1 ${info.color}`} />
                  <p className="text-xs text-muted-foreground capitalize mb-1">{platform}</p>
                  <p className="text-2xl font-bold">{cap}</p>
                  <p className="text-xs text-muted-foreground">posts/day</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* System Issues */}
      {unresolvedIssues.length > 0 && (
        <Card className="border-red-500/20 bg-red-500/5">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-4 w-4" />
              Active Issues ({unresolvedIssues.length})
            </CardTitle>
            <CardDescription>Issues requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {unresolvedIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                >
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 ${
                      issue.severity === "CRITICAL"
                        ? "bg-red-500"
                        : issue.severity === "HIGH"
                        ? "bg-orange-500"
                        : issue.severity === "MEDIUM"
                        ? "bg-yellow-500"
                        : "bg-blue-500"
                    }`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {issue.type}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          issue.severity === "CRITICAL"
                            ? "border-red-500 text-red-400"
                            : issue.severity === "HIGH"
                            ? "border-orange-500 text-orange-400"
                            : ""
                        }`}
                      >
                        {issue.severity}
                      </Badge>
                    </div>
                    <p className="text-sm">{issue.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Fix: {issue.recommended_fix}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Platform Setup Dialog */}
      {showSetupGuide && selectedPlatformSetup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-lg mx-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {PLATFORM_INFO[selectedPlatformSetup].name} Setup
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowSetupGuide(false);
                    setSelectedPlatformSetup(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <pre className="text-xs whitespace-pre-wrap bg-muted p-4 rounded-lg overflow-auto max-h-64">
                {setupInstructions}
              </pre>
              <div className="flex justify-end gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSetupGuide(false);
                    setSelectedPlatformSetup(null);
                  }}
                >
                  Close
                </Button>
                <Button onClick={copyEnvTemplate}>
                  Copy .env Template
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
