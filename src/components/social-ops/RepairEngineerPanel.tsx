"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Activity,
  RefreshCw,
  Search,
  Bug,
  Shield,
  Zap,
} from "lucide-react";
import { useState } from "react";
import type { DetectedIssue, AccountProfile } from "@/types/social-ops";

function IssueCard({ issue, onResolve }: { issue: DetectedIssue; onResolve: () => void }) {
  const getSeverityColor = (severity: DetectedIssue["severity"]) => {
    switch (severity) {
      case "CRITICAL":
        return "border-red-500/50 bg-red-500/10";
      case "HIGH":
        return "border-orange-500/50 bg-orange-500/10";
      case "MEDIUM":
        return "border-yellow-500/50 bg-yellow-500/10";
      case "LOW":
        return "border-blue-500/50 bg-blue-500/10";
    }
  };

  const getTypeIcon = (type: DetectedIssue["type"]) => {
    switch (type) {
      case "NICHE_DRIFT":
        return <AlertTriangle className="h-4 w-4" />;
      case "WORKFLOW_FAILURE":
        return <Bug className="h-4 w-4" />;
      case "MONETIZATION_MISMATCH":
        return <Shield className="h-4 w-4" />;
    }
  };

  return (
    <Card className={`border ${getSeverityColor(issue.severity)}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 ${
              issue.severity === "CRITICAL" ? "text-red-400" :
              issue.severity === "HIGH" ? "text-orange-400" :
              issue.severity === "MEDIUM" ? "text-yellow-400" : "text-blue-400"
            }`}>
              {getTypeIcon(issue.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <Badge variant="outline" className="text-xs">
                  {issue.type.replace(/_/g, " ")}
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
                <Badge
                  variant={issue.status === "RESOLVED" ? "default" : "outline"}
                  className={`text-xs ${
                    issue.status === "RESOLVED"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : ""
                  }`}
                >
                  {issue.status}
                </Badge>
              </div>
              <p className="font-medium text-sm mb-2">{issue.description}</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p><span className="font-medium">Root Cause:</span> {issue.root_cause}</p>
                <p><span className="font-medium">Recommended Fix:</span> {issue.recommended_fix}</p>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Detected: {new Date(issue.detected_at).toLocaleString()}
              </p>
            </div>
          </div>
          {issue.status !== "RESOLVED" && (
            <Button size="sm" variant="outline" onClick={onResolve}>
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Resolve
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function RepairEngineerPanel() {
  const {
    accounts,
    issues,
    events,
    config,
    addIssue,
    resolveIssue,
    addEvent,
    updateAgentStatus,
  } = useSocialOpsStore();

  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [healthReport, setHealthReport] = useState<{
    overall_status: string;
    active_accounts: number;
    recent_issues: number;
    recommendations: string[];
  } | null>(null);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);

  const runSystemHealthCheck = async () => {
    setIsScanning(true);
    setScanProgress(0);
    updateAgentStatus("REPAIR_ENGINEER", "RUNNING", "Running system health check...");
    addEvent(createEvent("AGENT_TRIGGERED", "REPAIR_ENGINEER started health check", { severity: "INFO" }));

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setScanProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch("/api/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "system_health_check",
          data: {
            accounts,
            config,
            recent_events: events.slice(0, 20),
          },
        }),
      });

      const data = await response.json();
      clearInterval(progressInterval);
      setScanProgress(100);

      if (data.success && data.health_report) {
        setHealthReport(data.health_report);
        addEvent(createEvent("FIX_APPLIED", "System health check completed", {
          severity: data.health_report.overall_status === "HEALTHY" ? "SUCCESS" : "WARNING",
        }));
      }
    } catch (error) {
      console.error("Health check failed:", error);
      addEvent(createEvent("WORKFLOW_FAILURE", "Health check failed", { severity: "ERROR" }));
    } finally {
      setIsScanning(false);
      updateAgentStatus("REPAIR_ENGINEER", "COMPLETED");
      setTimeout(() => setScanProgress(0), 1000);
    }
  };

  const runIssueDetection = async () => {
    if (!selectedAccount) return;

    setIsScanning(true);
    updateAgentStatus("REPAIR_ENGINEER", "RUNNING", "Detecting issues...");

    try {
      const response = await fetch("/api/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "detect_issues",
          data: {
            account: {
              assigned_niche: selectedAccount.assigned_niche,
              platform: selectedAccount.platform,
              account_name: selectedAccount.account_name,
            },
            recent_content: [],
            performance_metrics: {
              engagement_rate: 0.02,
              follower_growth: 5,
              content_velocity: 0.8,
            },
          },
        }),
      });

      const data = await response.json();

      if (data.success && data.issues) {
        data.issues.forEach((issue: DetectedIssue) => {
          addIssue(issue);
        });
        addEvent(createEvent("DRIFT_DETECTED", `Detected ${data.issues.length} issues for "${selectedAccount.account_name}"`, {
          account_name: selectedAccount.account_name,
          severity: data.issues.length > 0 ? "WARNING" : "SUCCESS",
        }));
      }
    } catch (error) {
      console.error("Issue detection failed:", error);
      addEvent(createEvent("WORKFLOW_FAILURE", "Issue detection failed", { severity: "ERROR" }));
    } finally {
      setIsScanning(false);
      updateAgentStatus("REPAIR_ENGINEER", "COMPLETED");
    }
  };

  const handleResolveIssue = async (issueId: string) => {
    const issue = issues.find((i) => i.id === issueId);
    if (!issue) return;

    try {
      const response = await fetch("/api/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_fix",
          data: { issue },
        }),
      });

      const data = await response.json();

      if (data.success) {
        resolveIssue(issueId);
        addEvent(createEvent("FIX_APPLIED", `Issue "${issue.type}" resolved`, {
          severity: "SUCCESS",
        }));
      }
    } catch (error) {
      console.error("Failed to resolve issue:", error);
    }
  };

  const unresolvedIssues = issues.filter((i) => i.status !== "RESOLVED");
  const resolvedIssues = issues.filter((i) => i.status === "RESOLVED");

  return (
    <div className="space-y-6">
      {/* Health Check Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="h-4 w-4" />
                REPAIR_ENGINEER
              </CardTitle>
              <CardDescription>System diagnostics and issue resolution</CardDescription>
            </div>
            <Button onClick={runSystemHealthCheck} disabled={isScanning}>
              {isScanning ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4 mr-2" />
                  Run Health Check
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        {scanProgress > 0 && (
          <CardContent className="pt-0">
            <Progress value={scanProgress} className="h-2" />
            <p className="text-xs text-muted-foreground mt-2">
              Scanning system components...
            </p>
          </CardContent>
        )}
      </Card>

      {/* Health Report */}
      {healthReport && (
        <Card className={`${
          healthReport.overall_status === "HEALTHY"
            ? "border-emerald-500/20 bg-emerald-500/5"
            : healthReport.overall_status === "DEGRADED"
            ? "border-yellow-500/20 bg-yellow-500/5"
            : "border-red-500/20 bg-red-500/5"
        }`}>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4" />
              System Health Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="p-4 rounded-lg bg-background/50">
                <p className="text-xs text-muted-foreground">Overall Status</p>
                <p className={`text-xl font-bold ${
                  healthReport.overall_status === "HEALTHY"
                    ? "text-emerald-400"
                    : healthReport.overall_status === "DEGRADED"
                    ? "text-yellow-400"
                    : "text-red-400"
                }`}>
                  {healthReport.overall_status}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-background/50">
                <p className="text-xs text-muted-foreground">Active Accounts</p>
                <p className="text-xl font-bold">{healthReport.active_accounts}/{healthReport.total_accounts}</p>
              </div>
              <div className="p-4 rounded-lg bg-background/50">
                <p className="text-xs text-muted-foreground">Recent Issues</p>
                <p className="text-xl font-bold">{healthReport.recent_issues}</p>
              </div>
            </div>
            {healthReport.recommendations.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Recommendations:</p>
                <ul className="space-y-1">
                  {healthReport.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                      <AlertTriangle className="h-3 w-3" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Issue Detection */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="h-4 w-4" />
                Issue Detection
              </CardTitle>
              <CardDescription>Scan accounts for issues</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.account_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={runIssueDetection}
                disabled={isScanning || !selectedAccount}
                variant="outline"
              >
                <Bug className="h-4 w-4 mr-2" />
                Detect Issues
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Issues Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-muted/30">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{issues.length}</p>
            <p className="text-xs text-muted-foreground">Total Issues</p>
          </CardContent>
        </Card>
        <Card className="bg-orange-500/5 border-orange-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-orange-400">{unresolvedIssues.length}</p>
            <p className="text-xs text-muted-foreground">Unresolved</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{resolvedIssues.length}</p>
            <p className="text-xs text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detected Issues</CardTitle>
          <CardDescription>Issues found by the REPAIR_ENGINEER agent</CardDescription>
        </CardHeader>
        <CardContent>
          {issues.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle2 className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No issues detected</p>
              <p className="text-sm">Run a health check or issue detection to find problems</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {issues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    onResolve={() => handleResolveIssue(issue.id)}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
