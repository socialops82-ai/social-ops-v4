"use client";

import { useSocialOpsStore } from "@/store/social-ops-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Youtube,
  Instagram,
  Twitter,
  Music2,
  Zap,
  Shield,
  Bot,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useState } from "react";
import type { Platform } from "@/types/social-ops";

const PLATFORM_CONFIG: Record<Platform, { name: string; icon: React.ElementType; color: string; bgColor: string }> = {
  youtube: { name: "YouTube", icon: Youtube, color: "text-red-500", bgColor: "bg-red-500/10 border-red-500/30" },
  tiktok: { name: "TikTok", icon: Music2, color: "text-pink-500", bgColor: "bg-pink-500/10 border-pink-500/30" },
  instagram: { name: "Instagram", icon: Instagram, color: "text-purple-500", bgColor: "bg-purple-500/10 border-purple-500/30" },
  x: { name: "X (Twitter)", icon: Twitter, color: "text-blue-400", bgColor: "bg-blue-500/10 border-blue-500/30" },
};

const AGENT_ICONS = {
  RESEARCHER: Bot,
  CREATOR_UPLOADER: Zap,
  MANAGER: Shield,
  REPAIR_ENGINEER: RefreshCw,
};

interface PlatformSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartWorkflow: (platforms: Platform[]) => void;
  isRunning: boolean;
}

export function PlatformSelectionModal({
  open,
  onOpenChange,
  onStartWorkflow,
  isRunning,
}: PlatformSelectionModalProps) {
  const { config, platformConnections, agentStatuses } = useSocialOpsStore();
  
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(
    config.platforms_active.length > 0 ? [config.platforms_active[0]] : ["youtube"]
  );

  const togglePlatform = (platform: Platform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
    );
  };

  const handleStart = () => {
    if (selectedPlatforms.length > 0) {
      onStartWorkflow(selectedPlatforms);
      onOpenChange(false);
    }
  };

  const connectedPlatforms = platformConnections.filter((p) => p.connected).map((p) => p.platform);
  const enabledAgents = agentStatuses.filter((a) => a.enabled);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Start Autonomous Workflow
          </DialogTitle>
          <DialogDescription>
            Select which platform(s) to research and configure your agents before starting
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Platform Selection */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Select Target Platform(s)</Label>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(PLATFORM_CONFIG).map(([platform, config]) => {
                const Icon = config.icon;
                const isSelected = selectedPlatforms.includes(platform as Platform);
                const isConnected = connectedPlatforms.includes(platform as Platform);

                return (
                  <Card
                    key={platform}
                    className={`cursor-pointer transition-all ${
                      isSelected
                        ? `${config.bgColor} border-2`
                        : "border border-border hover:border-primary/30"
                    }`}
                    onClick={() => togglePlatform(platform as Platform)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${isSelected ? config.bgColor : "bg-muted"}`}>
                            <Icon className={`h-5 w-5 ${isSelected ? config.color : "text-muted-foreground"}`} />
                          </div>
                          <div>
                            <p className="font-medium">{config.name}</p>
                            {isConnected && (
                              <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-400">
                                Connected
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Checkbox
                          checked={isSelected}
                          onChange={() => togglePlatform(platform as Platform)}
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Connected Accounts Status */}
          <div className="p-4 rounded-lg bg-muted/50 border">
            <Label className="text-sm font-medium mb-2 block">Connected Accounts</Label>
            {connectedPlatforms.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {connectedPlatforms.map((platform) => {
                  const config = PLATFORM_CONFIG[platform];
                  const connection = platformConnections.find((p) => p.platform === platform);
                  return (
                    <Badge key={platform} variant="secondary" className="gap-1">
                      <config.icon className={`h-3 w-3 ${config.color}`} />
                      {connection?.account_name || config.name}
                    </Badge>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No accounts connected. Agents will work in simulation mode. Go to Settings → Platform Connections to connect real accounts.
              </p>
            )}
          </div>

          {/* Agents to Run */}
          <div className="p-4 rounded-lg bg-muted/50 border">
            <Label className="text-sm font-medium mb-2 block">Agents to Execute</Label>
            <div className="grid grid-cols-2 gap-2">
              {agentStatuses.map((agent) => {
                const Icon = AGENT_ICONS[agent.type];
                return (
                  <div
                    key={agent.type}
                    className={`flex items-center gap-2 p-2 rounded ${
                      agent.enabled ? "bg-emerald-500/10" : "bg-muted/50 opacity-50"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${agent.enabled ? "text-emerald-400" : "text-muted-foreground"}`} />
                    <span className="text-sm">{agent.type.replace("_", "/")}</span>
                    <Badge variant="outline" className="text-[10px] ml-auto">
                      {agent.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Workflow Preview */}
          <div className="p-4 rounded-lg border border-primary/20 bg-primary/5">
            <Label className="text-sm font-medium mb-2 block">Workflow Preview</Label>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Bot className="h-4 w-4" />
                Research
              </span>
              <ArrowRight className="h-4 w-4" />
              <span className="flex items-center gap-1">
                <Shield className="h-4 w-4" />
                Approve
              </span>
              <ArrowRight className="h-4 w-4" />
              <span className="flex items-center gap-1">
                <Zap className="h-4 w-4" />
                Create
              </span>
              <ArrowRight className="h-4 w-4" />
              <span className="flex items-center gap-1">
                <RefreshCw className="h-4 w-4" />
                Verify
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Selected platforms: {selectedPlatforms.length > 0 ? selectedPlatforms.join(", ") : "None selected"}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleStart}
              disabled={selectedPlatforms.length === 0 || isRunning || enabledAgents.length === 0}
            >
              {isRunning ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Start Workflow
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
