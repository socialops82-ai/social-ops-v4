"use client";

import { useSocialOpsStore, createEvent } from "@/store/social-ops-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Activity, Settings, Bell, Zap, ChevronDown, Power, PowerOff, Check } from "lucide-react";
import type { AgentType } from "@/types/social-ops";

export function DashboardHeader() {
  const { config, agentStatuses, issues, toggleAgentEnabled, addEvent, setActiveTab } = useSocialOpsStore();
  
  const activeAgents = agentStatuses.filter((a) => a.enabled).length;
  const runningAgents = agentStatuses.filter((a) => a.status === "RUNNING").length;
  const criticalIssues = issues.filter((i) => i.severity === "CRITICAL" && i.status !== "RESOLVED").length;
  const allAgentsOn = agentStatuses.every((a) => a.enabled);
  const allAgentsOff = agentStatuses.every((a) => !a.enabled);

  const getSystemStatus = () => {
    if (criticalIssues > 0) return { label: "Critical", color: "bg-red-500" };
    if (runningAgents > 0) return { label: "Processing", color: "bg-yellow-500" };
    return { label: "Operational", color: "bg-emerald-500" };
  };

  const systemStatus = getSystemStatus();

  const handleToggleAllAgents = (turnOn: boolean) => {
    const agentTypes: AgentType[] = ["RESEARCHER", "CREATOR_UPLOADER", "MANAGER", "REPAIR_ENGINEER"];
    agentTypes.forEach((type) => {
      const currentlyEnabled = config.agents_enabled[type];
      if (turnOn && !currentlyEnabled) {
        toggleAgentEnabled(type);
      } else if (!turnOn && currentlyEnabled) {
        toggleAgentEnabled(type);
      }
    });
    addEvent(
      createEvent("CONFIG_CHANGED", `All agents turned ${turnOn ? "ON" : "OFF"}`, {
        severity: turnOn ? "SUCCESS" : "WARNING",
      })
    );
  };

  const handleToggleAgent = (agentType: AgentType) => {
    toggleAgentEnabled(agentType);
    const isEnabled = config.agents_enabled[agentType];
    addEvent(
      createEvent("CONFIG_CHANGED", `${agentType} agent ${!isEnabled ? "enabled" : "disabled"}`, {
        severity: !isEnabled ? "SUCCESS" : "WARNING",
      })
    );
  };

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="h-full px-4 md:px-6 flex items-center justify-between">
        {/* Logo and Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold tracking-tight">SOCIAL OPS</h1>
              <p className="text-[10px] text-muted-foreground -mt-1">v4.0</p>
            </div>
          </div>
          
          {/* System Status */}
          <div className="hidden md:flex items-center gap-2 ml-4 px-3 py-1.5 rounded-full bg-muted/50">
            <div className={`w-2 h-2 rounded-full ${systemStatus.color} animate-pulse`} />
            <span className="text-xs font-medium">{systemStatus.label}</span>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Active Agents */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Active Agents:</span>
            <div className="flex gap-1">
              {agentStatuses.map((agent) => (
                <Badge
                  key={agent.type}
                  variant={agent.enabled ? "default" : "outline"}
                  className={`text-[10px] px-2 ${
                    agent.status === "RUNNING"
                      ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/50"
                      : agent.enabled
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50"
                      : "opacity-50"
                  }`}
                >
                  {agent.type.charAt(0)}
                </Badge>
              ))}
            </div>
          </div>

          {/* Platform Pills */}
          <div className="hidden md:flex items-center gap-1">
            {config.platforms_active.map((platform) => (
              <Badge
                key={platform}
                variant="secondary"
                className="text-xs capitalize"
              >
                {platform}
              </Badge>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1">
            {/* Theme Toggle */}
            <ThemeToggle />

            <Button variant="ghost" size="icon" className="relative h-9 w-9">
              <Bell className="h-4 w-4" />
              {criticalIssues > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                  {criticalIssues}
                </span>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1">
                  <Activity className="h-4 w-4" />
                  <span className="hidden sm:inline">Quick Actions</span>
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Agents Control</span>
                  <Badge variant={allAgentsOn ? "default" : allAgentsOff ? "outline" : "secondary"} className="text-[10px]">
                    {activeAgents}/4 ON
                  </Badge>
                </DropdownMenuLabel>
                
                {/* Toggle All Agents */}
                <div className="flex gap-1 px-2 py-1">
                  <Button
                    size="sm"
                    variant={allAgentsOn ? "default" : "outline"}
                    className="flex-1 h-7 text-xs"
                    onClick={() => handleToggleAllAgents(true)}
                  >
                    <Power className="h-3 w-3 mr-1" />
                    All ON
                  </Button>
                  <Button
                    size="sm"
                    variant={allAgentsOff ? "destructive" : "outline"}
                    className="flex-1 h-7 text-xs"
                    onClick={() => handleToggleAllAgents(false)}
                  >
                    <PowerOff className="h-3 w-3 mr-1" />
                    All OFF
                  </Button>
                </div>

                <DropdownMenuSeparator />

                {/* Individual Agent Toggles */}
                {agentStatuses.map((agent) => (
                  <DropdownMenuItem
                    key={agent.type}
                    onClick={() => handleToggleAgent(agent.type)}
                    className="flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      {agent.enabled ? (
                        <Power className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <PowerOff className="h-4 w-4 text-muted-foreground" />
                      )}
                      {agent.type.replace("_", "/")}
                    </span>
                    {agent.enabled && <Check className="h-4 w-4 text-emerald-400" />}
                  </DropdownMenuItem>
                ))}

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={() => setActiveTab("settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Open Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
