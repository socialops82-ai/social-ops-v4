"use client";

import { useEffect, useCallback, useRef } from "react";
import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import type { Platform, NicheCandidate, AccountProfile } from "@/types/social-ops";

// AI-powered agent orchestration hook
export function useAgentOrchestration() {
  const {
    config,
    agentStatuses,
    nicheCandidates,
    accounts,
    platformConnections,
    setNicheCandidates,
    approveNiche,
    setContentIdeas,
    setProductionBriefs,
    addAccount,
    addEvent,
    updateAgentStatus,
    setBrandKit,
    setRevenueProjection,
  } = useSocialOpsStore();

  const isRunningRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check if agent is enabled
  const isAgentEnabled = useCallback(
    (agentType: string) => {
      const agent = agentStatuses.find((a) => a.type === agentType);
      return agent?.enabled ?? false;
    },
    [agentStatuses]
  );

  // Check if agent is idle
  const isAgentIdle = useCallback(
    (agentType: string) => {
      const agent = agentStatuses.find((a) => a.type === agentType);
      return agent?.status === "IDLE";
    },
    [agentStatuses]
  );

  // Get connected account for platform
  const getConnectedAccount = useCallback(
    (platform: Platform) => {
      return platformConnections.find((p) => p.platform === platform && p.connected);
    },
    [platformConnections]
  );

  // AI Decision - Evaluate niche
  const aiEvaluateNiche = useCallback(async (niche: NicheCandidate): Promise<{
    decision: "approve" | "reject" | "modify" | "pending";
    confidence: number;
    reasoning: string;
  }> => {
    try {
      const response = await fetch("/api/ai-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate_niche",
          data: {
            name: niche.name,
            description: niche.description,
            platform: niche.platform,
            scores: niche.scores,
            probability_index: niche.probability_index,
          },
        }),
      });

      const data = await response.json();
      return data.decision || { decision: "pending", confidence: 50, reasoning: "AI evaluation unavailable" };
    } catch (error) {
      console.error("AI niche evaluation failed:", error);
      return { decision: "pending", confidence: 50, reasoning: "AI evaluation failed" };
    }
  }, []);

  // AI Decision - Get brand identity
  const aiGetBrandIdentity = useCallback(async (niche: string, platform: string) => {
    try {
      const response = await fetch("/api/ai-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "brand_identity",
          data: { niche, platform },
        }),
      });

      const data = await response.json();
      return data.brand || null;
    } catch (error) {
      console.error("AI brand identity failed:", error);
      return null;
    }
  }, []);

  // AI Decision - Get content strategy
  const aiGetContentStrategy = useCallback(async (niche: string, platform: string) => {
    try {
      const response = await fetch("/api/ai-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "content_strategy",
          data: { niche, platform },
        }),
      });

      const data = await response.json();
      return data.strategy || null;
    } catch (error) {
      console.error("AI content strategy failed:", error);
      return null;
    }
  }, []);

  // Run RESEARCHER agent - generates niche candidates
  const runResearcher = useCallback(
    async (platforms: Platform[]): Promise<NicheCandidate[] | null> => {
      if (!isAgentEnabled("RESEARCHER") || !isAgentIdle("RESEARCHER")) {
        return null;
      }

      updateAgentStatus("RESEARCHER", "RUNNING", `Researching niches for ${platforms.join(", ")}...`);
      addEvent(
        createEvent("AGENT_TRIGGERED", `[RESEARCHER] Starting research for ${platforms.join(", ")}`, {
          severity: "INFO",
        })
      );

      const allCandidates: NicheCandidate[] = [];

      for (const platform of platforms) {
        try {
          const response = await fetch("/api/researcher", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              platform,
              constraints: {
                allow_high_risk: config.monetization_constraints.allow_high_risk_experiments,
                monetization_types: Object.entries(config.monetization_constraints)
                  .filter(([_, enabled]) => enabled)
                  .map(([key]) => key.replace("allow_", "")),
              },
            }),
          });

          const data = await response.json();

          if (data.success && data.candidates) {
            allCandidates.push(...data.candidates);
            addEvent(
              createEvent("NICHE_PROPOSAL", `[RESEARCHER] Found ${data.candidates.length} niches for ${platform}`, {
                platform,
                severity: "SUCCESS",
              })
            );
          }
        } catch (error) {
          console.error(`Research failed for ${platform}:`, error);
          addEvent(
            createEvent("WORKFLOW_FAILURE", `[RESEARCHER] Failed to research ${platform}`, {
              platform,
              severity: "ERROR",
            })
          );
        }
      }

      if (allCandidates.length > 0) {
        // Sort by probability index
        allCandidates.sort((a, b) => b.probability_index - a.probability_index);
        setNicheCandidates(allCandidates);
        updateAgentStatus("RESEARCHER", "COMPLETED");
        return allCandidates;
      }

      updateAgentStatus("RESEARCHER", "ERROR");
      return null;
    },
    [config.monetization_constraints, isAgentEnabled, isAgentIdle, setNicheCandidates, updateAgentStatus, addEvent]
  );

  // Run MANAGER agent with AI decision - approves niches
  const runManager = useCallback(
    async (niche: NicheCandidate, useAI: boolean = true): Promise<boolean> => {
      if (!isAgentEnabled("MANAGER") || !isAgentIdle("MANAGER")) {
        return false;
      }

      updateAgentStatus("MANAGER", "RUNNING", `Evaluating niche: ${niche.name}`);

      // Use AI for decision if enabled
      if (useAI) {
        addEvent(
          createEvent("AGENT_TRIGGERED", `[MANAGER] AI evaluating niche: ${niche.name}`, {
            severity: "INFO",
          })
        );

        const aiDecision = await aiEvaluateNiche(niche);

        addEvent(
          createEvent("NICHE_APPROVAL", `[MANAGER] AI Decision: ${aiDecision.decision.toUpperCase()} (Confidence: ${aiDecision.confidence}%)
Reasoning: ${aiDecision.reasoning}`, {
            platform: niche.platform,
            assigned_niche: niche.name,
            severity: aiDecision.decision === "approve" ? "SUCCESS" : aiDecision.decision === "reject" ? "WARNING" : "INFO",
          })
        );

        if (aiDecision.decision === "approve") {
          approveNiche(niche.id);
          updateAgentStatus("MANAGER", "COMPLETED");
          return true;
        } else if (aiDecision.decision === "modify") {
          // Approve but note modifications needed
          approveNiche(niche.id);
          updateAgentStatus("MANAGER", "COMPLETED");
          return true;
        } else {
          updateAgentStatus("MANAGER", "COMPLETED");
          return false;
        }
      }

      // Fallback to rule-based approval
      const meetsCriteria =
        niche.probability_index >= 6.5 &&
        niche.scores.compliance_risk <= 4 &&
        niche.scores.demand >= 6;

      if (meetsCriteria) {
        approveNiche(niche.id);
        updateAgentStatus("MANAGER", "COMPLETED");
        addEvent(
          createEvent("NICHE_APPROVAL", `[MANAGER] Approved niche: ${niche.name}`, {
            platform: niche.platform,
            assigned_niche: niche.name,
            severity: "SUCCESS",
          })
        );
        return true;
      }

      updateAgentStatus("MANAGER", "COMPLETED");
      return false;
    },
    [isAgentEnabled, isAgentIdle, approveNiche, updateAgentStatus, addEvent, aiEvaluateNiche]
  );

  // Run CREATOR_UPLOADER agent with AI - creates content
  const runCreator = useCallback(
    async (niche: NicheCandidate, useAI: boolean = true): Promise<AccountProfile | null> => {
      if (!isAgentEnabled("CREATOR_UPLOADER") || !isAgentIdle("CREATOR_UPLOADER")) {
        return null;
      }

      updateAgentStatus("CREATOR_UPLOADER", "RUNNING", `Creating content for: ${niche.name}`);

      // Check for connected account
      const connectedAccount = getConnectedAccount(niche.platform);

      if (connectedAccount) {
        addEvent(
          createEvent("ACCOUNT_CREATED", `[CREATOR] Using connected ${niche.platform} account: ${connectedAccount.account_name}`, {
            platform: niche.platform,
            account_name: connectedAccount.account_name,
            severity: "INFO",
          })
        );
      }

      try {
        // Get AI brand identity
        let brandName = `${niche.name.replace(/\s+/g, "").toLowerCase()}_official`;
        if (useAI) {
          const brandIdentity = await aiGetBrandIdentity(niche.name, niche.platform);
          if (brandIdentity?.name_suggestions?.[0]) {
            brandName = brandIdentity.name_suggestions[0];
          }
          addEvent(
            createEvent("BRAND_KIT_CREATED", `[CREATOR] AI generated brand identity: ${brandName}`, {
              severity: "INFO",
            })
          );
        }

        // Generate brand kit
        const brandKitResponse = await fetch("/api/brand-kit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            niche: niche.name,
            platform: niche.platform,
            description: niche.description,
          }),
        });
        const brandKitData = await brandKitResponse.json();

        // Get AI content strategy
        let contentStrategy = null;
        if (useAI) {
          contentStrategy = await aiGetContentStrategy(niche.name, niche.platform);
          if (contentStrategy) {
            addEvent(
              createEvent("CONTENT_IDEA_GENERATED", `[CREATOR] AI generated content strategy with ${contentStrategy.content_pillars?.length || 0} pillars`, {
                severity: "INFO",
              })
            );
          }
        }

        // Generate content
        const contentResponse = await fetch("/api/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            niche: niche.name,
            platform: niche.platform,
            contentType: "ideas",
            count: 10,
          }),
        });
        const contentData = await contentResponse.json();

        // Create account profile
        const accountName = connectedAccount?.account_name || brandName;
        const newAccount: AccountProfile = {
          id: connectedAccount?.account_id || generateId(),
          platform: niche.platform,
          account_name: accountName,
          assigned_niche: niche.name,
          target_audience: `Audience interested in ${niche.name}`,
          positioning_angle: niche.description,
          monetization_model: "Mixed",
          status: connectedAccount ? "ACTIVE" : "ACTIVE",
          created_at: new Date().toISOString(),
          brand_kit: brandKitData.brandKit,
        };

        if (!connectedAccount) {
          addAccount(newAccount);
        }

        if (brandKitData.brandKit) {
          setBrandKit(newAccount.id, brandKitData.brandKit);
        }

        if (contentData.content_ideas) {
          setContentIdeas(contentData.content_ideas);
        }

        // Generate revenue projection
        const revenueResponse = await fetch("/api/revenue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            account_id: newAccount.id,
            platform: niche.platform,
            niche: niche.name,
          }),
        });
        const revenueData = await revenueResponse.json();

        if (revenueData.projection) {
          setRevenueProjection(newAccount.id, revenueData.projection);
        }

        updateAgentStatus("CREATOR_UPLOADER", "COMPLETED");

        addEvent(
          createEvent("ACCOUNT_CREATED", `[CREATOR] Created account "${accountName}" for niche "${niche.name}"${connectedAccount ? " (linked to connected account)" : ""}`, {
            platform: niche.platform,
            account_name: accountName,
            assigned_niche: niche.name,
            severity: "SUCCESS",
          })
        );

        return newAccount;
      } catch (error) {
        console.error("Creator agent failed:", error);
        updateAgentStatus("CREATOR_UPLOADER", "ERROR");
        return null;
      }
    },
    [
      isAgentEnabled,
      isAgentIdle,
      getConnectedAccount,
      addAccount,
      setContentIdeas,
      setBrandKit,
      setRevenueProjection,
      updateAgentStatus,
      addEvent,
      aiGetBrandIdentity,
      aiGetContentStrategy,
    ]
  );

  // Run REPAIR_ENGINEER agent
  const runRepairEngineer = useCallback(async (): Promise<void> => {
    if (!isAgentEnabled("REPAIR_ENGINEER") || !isAgentIdle("REPAIR_ENGINEER")) {
      return;
    }

    updateAgentStatus("REPAIR_ENGINEER", "RUNNING", "Running system health check...");

    try {
      const response = await fetch("/api/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accounts,
          nicheCandidates,
        }),
      });

      const data = await response.json();
      updateAgentStatus("REPAIR_ENGINEER", "COMPLETED");

      if (data.issues && data.issues.length > 0) {
        addEvent(
          createEvent("DRIFT_DETECTED", `[REPAIR] Found ${data.issues.length} issues requiring attention`, {
            severity: "WARNING",
          })
        );
      } else {
        addEvent(
          createEvent("FIX_APPLIED", "[REPAIR] System health check passed - no issues found", {
            severity: "SUCCESS",
          })
        );
      }
    } catch (error) {
      console.error("Repair engineer failed:", error);
      updateAgentStatus("REPAIR_ENGINEER", "ERROR");
    }
  }, [accounts, nicheCandidates, isAgentEnabled, isAgentIdle, updateAgentStatus, addEvent]);

  // Main autonomous workflow with platform selection
  const runAutonomousCycle = useCallback(
    async (platforms: Platform[], useAI: boolean = true) => {
      if (isRunningRef.current || !isAgentEnabled("RESEARCHER")) {
        return;
      }

      isRunningRef.current = true;
      abortControllerRef.current = new AbortController();

      addEvent(
        createEvent("AGENT_TRIGGERED", `[AUTO] Starting autonomous workflow for ${platforms.join(", ")}`, {
          severity: "INFO",
        })
      );

      // Step 1: Run RESEARCHER
      const candidates = await runResearcher(platforms);

      if (!candidates || candidates.length === 0) {
        addEvent(
          createEvent("WORKFLOW_FAILURE", "[AUTO] No niche candidates found", {
            severity: "WARNING",
          })
        );
        isRunningRef.current = false;
        return;
      }

      // Step 2: Run MANAGER with AI
      const topNiche = candidates[0];
      if (isAgentEnabled("MANAGER")) {
        const approved = await runManager(topNiche, useAI);
        if (!approved) {
          addEvent(
            createEvent("WORKFLOW_FAILURE", `[AUTO] Niche "${topNiche.name}" not approved`, {
              severity: "WARNING",
            })
          );
          isRunningRef.current = false;
          return;
        }
      } else {
        approveNiche(topNiche.id);
      }

      // Step 3: Run CREATOR_UPLOADER with AI
      if (isAgentEnabled("CREATOR_UPLOADER")) {
        await runCreator(topNiche, useAI);
      }

      // Step 4: Run REPAIR_ENGINEER
      if (isAgentEnabled("REPAIR_ENGINEER")) {
        await runRepairEngineer();
      }

      addEvent(
        createEvent("AGENT_TRIGGERED", `[AUTO] Autonomous workflow completed successfully`, {
          severity: "SUCCESS",
        })
      );

      isRunningRef.current = false;
    },
    [
      isAgentEnabled,
      runResearcher,
      runManager,
      runCreator,
      runRepairEngineer,
      approveNiche,
      addEvent,
    ]
  );

  // Stop workflow
  const stopWorkflow = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    isRunningRef.current = false;

    // Reset all agents to IDLE
    ["RESEARCHER", "MANAGER", "CREATOR_UPLOADER", "REPAIR_ENGINEER"].forEach((agent) => {
      updateAgentStatus(agent as any, "IDLE");
    });

    addEvent(
      createEvent("CONFIG_CHANGED", "[AUTO] Workflow stopped by user", {
        severity: "WARNING",
      })
    );
  }, [updateAgentStatus, addEvent]);

  // Manual trigger for running agents
  const triggerAgent = useCallback(
    async (agentType: string, params?: Record<string, unknown>) => {
      const platforms = (params?.platforms as Platform[]) || config.platforms_active;
      const useAI = params?.useAI !== false;

      switch (agentType) {
        case "RESEARCHER":
          return runResearcher(platforms);
        case "MANAGER":
          const niche = params?.niche as NicheCandidate || nicheCandidates.find((n) => !n.mvp_recommendation);
          if (niche) {
            return runManager(niche, useAI);
          }
          return null;
        case "CREATOR_UPLOADER":
          const approvedNiche = params?.niche as NicheCandidate || nicheCandidates.find((n) => n.mvp_recommendation);
          if (approvedNiche) {
            return runCreator(approvedNiche, useAI);
          }
          return null;
        case "REPAIR_ENGINEER":
          return runRepairEngineer();
        default:
          return null;
      }
    },
    [config.platforms_active, nicheCandidates, runResearcher, runManager, runCreator, runRepairEngineer]
  );

  return {
    runAutonomousCycle,
    stopWorkflow,
    triggerAgent,
    runResearcher,
    runManager,
    runCreator,
    runRepairEngineer,
    isAgentEnabled,
    isAgentIdle,
    getConnectedAccount,
    aiEvaluateNiche,
    aiGetBrandIdentity,
    aiGetContentStrategy,
  };
}
