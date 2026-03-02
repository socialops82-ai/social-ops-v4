"use client";

import { useSocialOpsStore } from "@/store/social-ops-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  LayoutDashboard,
  Users,
  Search,
  FileText,
  DollarSign,
  Activity,
  Settings,
  Wrench,
  Zap,
} from "lucide-react";

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
}

const mainNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "accounts", label: "Accounts", icon: Users },
  { id: "research", label: "Research", icon: Search },
  { id: "content", label: "Content", icon: FileText },
  { id: "revenue", label: "Revenue", icon: DollarSign },
  { id: "events", label: "Events", icon: Activity },
];

const agentItems: NavItem[] = [
  { id: "researcher", label: "RESEARCHER", icon: Search },
  { id: "creator", label: "CREATOR", icon: FileText },
  { id: "manager", label: "MANAGER", icon: Users },
  { id: "repair", label: "REPAIR", icon: Wrench },
];

export function DashboardSidebar() {
  const { activeTab, setActiveTab, accounts, events, issues, config, agentStatuses } =
    useSocialOpsStore();

  const unresolvedIssues = issues.filter((i) => i.status !== "RESOLVED").length;

  return (
    <div className="h-full flex flex-col">
      {/* Navigation */}
      <ScrollArea className="flex-1 p-2">
        <div className="space-y-1">
          {mainNavItems.map((item) => (
            <Button
              key={item.id}
              variant={activeTab === item.id ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "w-full justify-start gap-2 h-9",
                activeTab === item.id && "bg-secondary"
              )}
              onClick={() => setActiveTab(item.id)}
            >
              <item.icon className="h-4 w-4" />
              <span className="flex-1 text-left text-sm">{item.label}</span>
              {item.id === "accounts" && accounts.length > 0 && (
                <span className="text-xs text-muted-foreground">{accounts.length}</span>
              )}
              {item.id === "events" && events.length > 0 && (
                <span className="text-xs text-muted-foreground">{events.length}</span>
              )}
            </Button>
          ))}
        </div>

        <Separator className="my-3" />

        {/* Agents Section */}
        <div className="space-y-1">
          <p className="text-[10px] font-medium text-muted-foreground px-2 mb-1 uppercase tracking-wider">
            AGENTS
          </p>
          {agentItems.map((item) => {
            const agentType =
              item.id === "creator"
                ? "CREATOR_UPLOADER"
                : (item.id.toUpperCase() as "RESEARCHER" | "CREATOR_UPLOADER" | "MANAGER" | "REPAIR_ENGINEER");
            const agentData = agentStatuses.find((a) => a.type === agentType);
            const isEnabled = agentData?.enabled ?? false;

            return (
              <Button
                key={item.id}
                variant={activeTab === item.id ? "secondary" : "ghost"}
                size="sm"
                className={cn("w-full justify-start gap-2 h-9", !isEnabled && "opacity-50")}
                onClick={() => setActiveTab(item.id)}
              >
                <item.icon className="h-4 w-4" />
                <span className="flex-1 text-left text-sm">{item.label}</span>
                {!isEnabled && (
                  <span className="text-xs text-muted-foreground">OFF</span>
                )}
              </Button>
            );
          })}
        </div>

        <Separator className="my-3" />

        {/* Settings */}
        <Button
          variant={activeTab === "settings" ? "secondary" : "ghost"}
          size="sm"
          className={cn(
            "w-full justify-start gap-2 h-9",
            activeTab === "settings" && "bg-secondary"
          )}
          onClick={() => setActiveTab("settings")}
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
          {unresolvedIssues > 0 && (
            <span className="ml-auto bg-red-500/20 text-red-400 text-xs px-1.5 py-0.5 rounded">
              {unresolvedIssues}
            </span>
          )}
        </Button>
      </ScrollArea>

      {/* Footer */}
      <div className="p-2 border-t border-border">
        <div className="flex items-center gap-2 px-2 py-2 rounded-lg bg-muted/50">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center shrink-0">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium truncate">SOCIAL OPS v4</p>
            <p className="text-[9px] text-muted-foreground">
              {config.autonomy_mode.replace("_", " ")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
