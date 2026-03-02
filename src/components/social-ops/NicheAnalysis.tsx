"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Play,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Target,
  BarChart3,
  Sparkles,
  Eye,
  Calendar,
} from "lucide-react";
import { useState } from "react";
import type { NicheCandidate, Platform } from "@/types/social-ops";

function ScoreBar({ value, max = 10, label, inverse = false }: { value: number; max?: number; label: string; inverse?: boolean }) {
  const percentage = (value / max) * 100;
  const colorClass = inverse
    ? value <= 3 ? "bg-emerald-500" : value <= 6 ? "bg-yellow-500" : "bg-red-500"
    : value >= 7 ? "bg-emerald-500" : value >= 4 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}/{max}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${colorClass} transition-all duration-300`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

export function NicheAnalysis() {
  const {
    config,
    nicheCandidates,
    selectedNiche,
    setNicheCandidates,
    selectNiche,
    approveNiche,
    rejectNiche,
    addEvent,
    updateAgentStatus,
  } = useSocialOpsStore();

  const [selectedPlatform, setSelectedPlatform] = useState<Platform>(config.platforms_active[0] || "youtube");
  const [isResearching, setIsResearching] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const runResearch = async () => {
    setIsResearching(true);
    updateAgentStatus("RESEARCHER", "RUNNING", "Researching niche candidates...");

    try {
      const response = await fetch("/api/researcher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: selectedPlatform,
          constraints: {
            allow_high_risk: config.monetization_constraints.allow_high_risk_experiments,
            monetization_types: Object.entries(config.monetization_constraints)
              .filter(([_, enabled]) => enabled)
              .map(([key]) => key.replace("allow_", "")),
          },
        }),
      });

      const data = await response.json();

      if (data.success) {
        setNicheCandidates(data.candidates);
        addEvent(createEvent("NICHE_PROPOSAL", `Generated ${data.candidates.length} niche candidates for ${selectedPlatform}`, {
          platform: selectedPlatform,
          severity: "SUCCESS",
        }));

        // Auto-approve only in FULLY_AUTONOMOUS mode when agent is enabled
        const researcherEnabled = config.agents_enabled.RESEARCHER;
        if (config.autonomy_mode === "FULLY_AUTONOMOUS" && researcherEnabled && data.candidates.length > 0) {
          const topNiche = data.candidates[0];
          setTimeout(() => {
            approveNiche(topNiche.id);
            addEvent(createEvent("NICHE_APPROVAL", `[AUTO] Niche "${topNiche.name}" auto-approved (${config.autonomy_mode} mode)`, {
              platform: selectedPlatform,
              assigned_niche: topNiche.name,
              severity: "SUCCESS",
              next_action: "Auto-generating content...",
            }));
          }, 500);
        } else if (config.autonomy_mode === "SEMI_AUTOMATIC" || config.autonomy_mode === "FULLY_MANUAL") {
          addEvent(createEvent("NICHE_PROPOSAL", `${data.candidates.length} niches awaiting manual review (${config.autonomy_mode} mode)`, {
            platform: selectedPlatform,
            severity: "INFO",
            next_action: "Review and approve/reject niches manually",
          }));
        }
      }
    } catch (error) {
      console.error("Research failed:", error);
      addEvent(createEvent("NICHE_PROPOSAL", "Failed to generate niche candidates", { severity: "ERROR" }));
    } finally {
      setIsResearching(false);
      updateAgentStatus("RESEARCHER", "COMPLETED");
    }
  };

  const handleApprove = (nicheId: string) => {
    approveNiche(nicheId);
    const niche = nicheCandidates.find((n) => n.id === nicheId);
    if (niche) {
      addEvent(createEvent("NICHE_APPROVAL", `Niche "${niche.name}" approved for ${selectedPlatform}`, {
        platform: selectedPlatform,
        assigned_niche: niche.name,
        severity: "SUCCESS",
        next_action: "Generate brand kit for approved niche",
      }));
    }
  };

  const handleReject = (nicheId: string) => {
    const niche = nicheCandidates.find((n) => n.id === nicheId);
    rejectNiche(nicheId);
    if (niche) {
      addEvent(createEvent("NICHE_REJECTION", `Niche "${niche.name}" rejected`, {
        platform: selectedPlatform,
        severity: "WARNING",
      }));
    }
  };

  const handleViewDetails = (niche: NicheCandidate) => {
    selectNiche(niche);
    setShowDetail(true);
  };

  return (
    <div className="space-y-6">
      {/* Research Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Search className="h-4 w-4" />
                Niche Research
              </CardTitle>
              <CardDescription>
                Generate and analyze niche opportunities
                {config.autonomy_mode === "FULLY_AUTONOMOUS" && (
                  <span className="text-emerald-400 ml-2">• Auto-approve enabled</span>
                )}
                {config.autonomy_mode === "SEMI_AUTOMATIC" && (
                  <span className="text-yellow-400 ml-2">• Manual approval required</span>
                )}
                {config.autonomy_mode === "FULLY_MANUAL" && (
                  <span className="text-blue-400 ml-2">• Full manual control</span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedPlatform}
                onValueChange={(value) => setSelectedPlatform(value as Platform)}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {config.platforms_allowed.map((platform) => (
                    <SelectItem key={platform} value={platform} className="capitalize">
                      {platform}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={runResearch} disabled={isResearching}>
                {isResearching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Researching...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Run Research
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Niche Candidates Table */}
      {nicheCandidates.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Niche Candidates
            </CardTitle>
            <CardDescription>
              Scored and ranked by probability index
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Niche</TableHead>
                    <TableHead className="text-center">Demand</TableHead>
                    <TableHead className="text-center">Competition</TableHead>
                    <TableHead className="text-center">Monetization</TableHead>
                    <TableHead className="text-center">Fit</TableHead>
                    <TableHead className="text-center">Risk</TableHead>
                    <TableHead className="text-center font-bold">P.Index</TableHead>
                    <TableHead className="text-center">MVP</TableHead>
                    <TableHead className="w-24">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nicheCandidates.map((niche, index) => (
                    <TableRow key={niche.id} className="group">
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{niche.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {niche.description}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={niche.scores.demand >= 7 ? "default" : "outline"} className="w-8">
                          {niche.scores.demand}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={`w-8 ${
                            niche.scores.competition <= 3
                              ? "border-emerald-500 text-emerald-400"
                              : niche.scores.competition <= 6
                              ? "border-yellow-500 text-yellow-400"
                              : "border-red-500 text-red-400"
                          }`}
                        >
                          {niche.scores.competition}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="w-8">
                          {niche.scores.monetization_depth}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="w-8">
                          {niche.scores.platform_fit}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={`w-8 ${
                            niche.scores.compliance_risk <= 3
                              ? "border-emerald-500 text-emerald-400"
                              : "border-yellow-500 text-yellow-400"
                          }`}
                        >
                          {niche.scores.compliance_risk}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-bold text-lg">{niche.probability_index}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        {niche.mvp_recommendation ? (
                          <Badge className="bg-emerald-500/20 text-emerald-400">MVP</Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleViewDetails(niche)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-emerald-400"
                            onClick={() => handleApprove(niche.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-400"
                            onClick={() => handleReject(niche.id)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Target className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">No niche candidates yet</p>
            <p className="text-sm mb-4">Run research to generate niche opportunities</p>
            <Button onClick={runResearch} disabled={isResearching}>
              <Sparkles className="h-4 w-4 mr-2" />
              Start Research
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Detail Modal */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          {selectedNiche && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {selectedNiche.name}
                </DialogTitle>
                <DialogDescription>{selectedNiche.description}</DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="scores" className="mt-4">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="scores">Scores</TabsTrigger>
                  <TabsTrigger value="validation">Validation Plan</TabsTrigger>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                </TabsList>

                <TabsContent value="scores" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <ScoreBar label="Demand" value={selectedNiche.scores.demand} />
                      <ScoreBar label="Content Velocity" value={selectedNiche.scores.content_velocity} />
                      <ScoreBar label="Monetization Depth" value={selectedNiche.scores.monetization_depth} />
                      <ScoreBar label="Platform Fit" value={selectedNiche.scores.platform_fit} />
                    </div>
                    <div className="space-y-3">
                      <ScoreBar label="Competition" value={selectedNiche.scores.competition} inverse />
                      <ScoreBar label="Sustainability" value={selectedNiche.scores.sustainability} />
                      <ScoreBar label="Scalability" value={selectedNiche.scores.scalability} />
                      <ScoreBar label="Compliance Risk" value={selectedNiche.scores.compliance_risk} inverse />
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Probability Index</span>
                      <span className="text-2xl font-bold">{selectedNiche.probability_index}</span>
                    </div>
                    <Progress value={selectedNiche.probability_index * 10} className="mt-2 h-2" />
                  </div>
                </TabsContent>

                <TabsContent value="validation" className="mt-4">
                  {selectedNiche.validation_plan ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        {selectedNiche.validation_plan.duration_days}-day validation plan
                      </div>

                      <div className="space-y-2">
                        {selectedNiche.validation_plan.milestones.map((milestone, idx) => (
                          <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                              D{milestone.day}
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-sm">{milestone.goal}</p>
                              <p className="text-xs text-muted-foreground">
                                {milestone.metric}: {milestone.target}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-4 rounded-lg border">
                        <p className="font-medium text-sm mb-2">Success Criteria</p>
                        <ul className="space-y-1">
                          {selectedNiche.validation_plan.success_criteria.map((criteria, idx) => (
                            <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                              <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                              {criteria}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No validation plan available</p>
                  )}
                </TabsContent>

                <TabsContent value="overview" className="mt-4">
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted/50">
                      <p className="font-medium mb-2">Description</p>
                      <p className="text-sm text-muted-foreground">{selectedNiche.description}</p>
                    </div>

                    <div className="flex gap-4">
                      <Badge variant="secondary" className="capitalize">
                        {selectedNiche.platform}
                      </Badge>
                      {selectedNiche.mvp_recommendation && (
                        <Badge className="bg-emerald-500/20 text-emerald-400">
                          MVP Recommended
                        </Badge>
                      )}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowDetail(false)}>
                  Close
                </Button>
                <Button
                  className="bg-emerald-500 hover:bg-emerald-600"
                  onClick={() => {
                    handleApprove(selectedNiche.id);
                    setShowDetail(false);
                  }}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approve Niche
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
