"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileText,
  Sparkles,
  Lightbulb,
  Video,
  Image as ImageIcon,
  MessageSquare,
  Copy,
  Check,
  AlertTriangle,
  Send,
  Youtube,
  Instagram,
  Twitter,
  Music2,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Calendar,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import type { ContentIdea, ProductionBrief, Platform, PublishedContent } from "@/types/social-ops";

const platformIcons: Record<Platform, React.ElementType> = {
  youtube: Youtube,
  tiktok: Music2,
  instagram: Instagram,
  x: Twitter,
};

const platformColors: Record<Platform, string> = {
  youtube: "text-red-500",
  tiktok: "text-pink-500",
  instagram: "text-purple-500",
  x: "text-blue-400",
};

function FormatIconComponent({ format }: { format: string }) {
  if (format.toLowerCase().includes("video")) return <Video className="h-4 w-4 text-muted-foreground" />;
  if (format.toLowerCase().includes("image") || format.toLowerCase().includes("photo")) return <ImageIcon className="h-4 w-4 text-muted-foreground" />;
  return <MessageSquare className="h-4 w-4 text-muted-foreground" />;
}

function ContentIdeaCard({ idea, onPublish }: { idea: ContentIdea; onPublish: (idea: ContentIdea) => void }) {
  const [copied, setCopied] = useState(false);

  const copyIdea = () => {
    navigator.clipboard.writeText(`${idea.title}\n\n${idea.description}\n\nHook: ${idea.hook}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="bg-muted/30 hover:bg-muted/50 transition-colors group">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <FormatIconComponent format={idea.format} />
              <Badge variant="outline" className="text-xs">
                {idea.format}
              </Badge>
              <Badge
                variant="outline"
                className={`text-xs ${
                  idea.estimated_engagement === "High"
                    ? "border-emerald-500 text-emerald-400"
                    : idea.estimated_engagement === "Medium"
                    ? "border-yellow-500 text-yellow-400"
                    : ""
                }`}
              >
                {idea.estimated_engagement} Engagement
              </Badge>
            </div>
            <h4 className="font-medium mb-1">{idea.title}</h4>
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {idea.description}
            </p>
            <div className="p-2 rounded bg-background/50 border border-dashed">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Hook: </span>
                {idea.hook}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Button
              variant="default"
              size="sm"
              className="h-8"
              onClick={() => onPublish(idea)}
            >
              <Send className="h-3 w-3 mr-1" />
              Publish
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={copyIdea}
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProductionBriefCard({ brief, onPublish }: { brief: ProductionBrief; onPublish: (brief: ProductionBrief) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="bg-muted/30">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="secondary" className="text-xs">{brief.format}</Badge>
              <Badge variant="outline" className="text-xs">{brief.duration}</Badge>
              {brief.disclosure_required && (
                <Badge className="bg-yellow-500/20 text-yellow-400 text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Disclosure
                </Badge>
              )}
            </div>
            <h4 className="font-medium">{brief.title}</h4>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => onPublish(brief)}
            >
              <Send className="h-3 w-3 mr-1" />
              Publish
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Collapse" : "Expand"}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="space-y-3 pt-3 border-t">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Script Outline</p>
              <p className="text-sm">{brief.script_outline}</p>
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Key Points</p>
              <ul className="space-y-1">
                {brief.key_points.map((point, idx) => (
                  <li key={idx} className="text-sm flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-xs shrink-0">
                      {idx + 1}
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-xs font-medium text-emerald-400 mb-1">Call to Action</p>
              <p className="text-sm">{brief.call_to_action}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ContentIdeasPanel() {
  const {
    accounts,
    contentIdeas,
    productionBriefs,
    selectedAccount,
    platformConnections,
    setContentIdeas,
    setProductionBriefs,
    addEvent,
    updateAgentStatus,
    addPublishedContent,
  } = useSocialOpsStore();

  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [contentType, setContentType] = useState<"ideas" | "briefs">("ideas");

  // Publish modal state
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [contentToPublish, setContentToPublish] = useState<ContentIdea | ProductionBrief | null>(null);
  const [contentToPublishType, setContentToPublishType] = useState<"idea" | "brief">("idea");
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | "">("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    success: boolean;
    postUrl?: string;
    error?: string;
    simulated?: boolean;
  } | null>(null);
  const [scheduleDate, setScheduleDate] = useState<string>("");
  const [scheduleTime, setScheduleTime] = useState<string>("");

  const connectedPlatforms = platformConnections.filter((p) => p.connected);

  const accountForContent = selectedAccountId
    ? accounts.find((a) => a.id === selectedAccountId)
    : selectedAccount;

  const openPublishModal = (content: ContentIdea | ProductionBrief, type: "idea" | "brief") => {
    setContentToPublish(content);
    setContentToPublishType(type);
    setPublishModalOpen(true);
    setPublishResult(null);
    setSelectedPlatform("");
    setScheduleDate("");
    setScheduleTime("");
  };

  const handlePublish = async () => {
    if (!contentToPublish || !selectedPlatform) return;

    setIsPublishing(true);
    setPublishResult(null);

    const connection = platformConnections.find((p) => p.platform === selectedPlatform);

    try {
      const publishContent = {
        title: contentToPublish.title,
        description: contentToPublishType === "idea"
          ? `${(contentToPublish as ContentIdea).description}\n\nHook: ${(contentToPublish as ContentIdea).hook}`
          : (contentToPublish as ProductionBrief).script_outline,
      };

      const scheduleFor = scheduleDate && scheduleTime
        ? new Date(`${scheduleDate}T${scheduleTime}`).toISOString()
        : undefined;

      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: selectedPlatform,
          content: publishContent,
          accessToken: connection?.access_token,
          scheduleFor,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const published: PublishedContent = {
          id: generateId(),
          platform: selectedPlatform,
          content_type: contentToPublishType,
          original_id: contentToPublish.id,
          title: contentToPublish.title,
          description: publishContent.description,
          post_id: data.postId,
          post_url: data.postUrl,
          status: data.scheduled ? "scheduled" : "published",
          published_at: data.scheduled ? undefined : new Date().toISOString(),
          scheduled_for: data.scheduledFor,
          simulated: data.simulated || false,
        };

        addPublishedContent(published);
        addEvent(
          createEvent(
            "CONTENT_IDEA_GENERATED",
            data.scheduled
              ? `Content scheduled for ${selectedPlatform}`
              : `Content published to ${selectedPlatform}`,
            {
              platform: selectedPlatform,
              severity: "SUCCESS",
            }
          )
        );

        setPublishResult({
          success: true,
          postUrl: data.postUrl,
          simulated: data.simulated,
        });
      } else {
        setPublishResult({
          success: false,
          error: data.error || "Publishing failed",
        });
      }
    } catch (error) {
      setPublishResult({
        success: false,
        error: String(error),
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const closePublishModal = () => {
    setPublishModalOpen(false);
    setContentToPublish(null);
    setPublishResult(null);
    setSelectedPlatform("");
    setScheduleDate("");
    setScheduleTime("");
  };

  const generateContent = async () => {
    if (!accountForContent?.assigned_niche) return;

    setIsGenerating(true);
    updateAgentStatus("CREATOR_UPLOADER", "RUNNING", `Generating ${contentType}...`);

    try {
      const response = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: accountForContent.assigned_niche,
          platform: accountForContent.platform,
          contentType,
          count: contentType === "ideas" ? 20 : 5,
          account_name: accountForContent.account_name,
          target_audience: accountForContent.target_audience,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (contentType === "ideas" && data.content_ideas) {
          setContentIdeas(data.content_ideas);
          addEvent(createEvent("CONTENT_IDEA_GENERATED", `Generated ${data.content_ideas.length} content ideas for "${accountForContent.account_name}"`, {
            account_name: accountForContent.account_name,
            assigned_niche: accountForContent.assigned_niche,
            severity: "SUCCESS",
          }));
        } else if (contentType === "briefs" && data.production_briefs) {
          setProductionBriefs(data.production_briefs);
          addEvent(createEvent("PRODUCTION_BRIEF_CREATED", `Generated ${data.production_briefs.length} production briefs for "${accountForContent.account_name}"`, {
            account_name: accountForContent.account_name,
            assigned_niche: accountForContent.assigned_niche,
            severity: "SUCCESS",
          }));
        }
      }
    } catch (error) {
      console.error("Content generation failed:", error);
      addEvent(createEvent("CONTENT_IDEA_GENERATED", "Failed to generate content", { severity: "ERROR" }));
    } finally {
      setIsGenerating(false);
      updateAgentStatus("CREATOR_UPLOADER", "COMPLETED");
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4" />
                Content Generator
              </CardTitle>
              <CardDescription>Generate niche-aligned content ideas and production briefs</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedAccountId || selectedAccount?.id || ""}
                onValueChange={setSelectedAccountId}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.account_name} ({account.platform})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={contentType}
                onValueChange={(v) => setContentType(v as "ideas" | "briefs")}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ideas">Ideas</SelectItem>
                  <SelectItem value="briefs">Briefs</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={generateContent}
                disabled={isGenerating || !accountForContent?.assigned_niche}
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Niche Warning */}
      {accountForContent && !accountForContent.assigned_niche && (
        <Card className="bg-yellow-500/10 border-yellow-500/20">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertTriangle className="h-5 w-5 text-yellow-400" />
            <div>
              <p className="font-medium">No Assigned Niche</p>
              <p className="text-sm text-muted-foreground">
                This account needs an assigned niche before content can be generated.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Content Display */}
      <Tabs defaultValue="ideas" className="w-full">
        <TabsList>
          <TabsTrigger value="ideas" className="gap-2">
            <Lightbulb className="h-4 w-4" />
            Content Ideas ({contentIdeas.length})
          </TabsTrigger>
          <TabsTrigger value="briefs" className="gap-2">
            <FileText className="h-4 w-4" />
            Production Briefs ({productionBriefs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ideas" className="mt-4">
          {contentIdeas.length > 0 ? (
            <ScrollArea className="h-[600px] pr-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {contentIdeas.map((idea) => (
                  <ContentIdeaCard key={idea.id} idea={idea} onPublish={openPublishModal} />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Lightbulb className="h-16 w-16 mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No content ideas yet</p>
                <p className="text-sm">
                  {accountForContent?.assigned_niche
                    ? "Click Generate to create content ideas"
                    : "Select an account with an assigned niche"}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="briefs" className="mt-4">
          {productionBriefs.length > 0 ? (
            <ScrollArea className="h-[600px] pr-4">
              <div className="space-y-4">
                {productionBriefs.map((brief) => (
                  <ProductionBriefCard key={brief.id} brief={brief} onPublish={openPublishModal} />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileText className="h-16 w-16 mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No production briefs yet</p>
                <p className="text-sm">
                  {accountForContent?.assigned_niche
                    ? "Select 'Briefs' and click Generate"
                    : "Select an account with an assigned niche"}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Publish Modal */}
      <Dialog open={publishModalOpen} onOpenChange={closePublishModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Publish Content
            </DialogTitle>
            <DialogDescription>
              Preview and publish your content to connected platforms
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Content Preview */}
            {contentToPublish && (
              <div className="p-3 rounded-lg bg-muted/50 border">
                <div className="flex items-center gap-2 mb-2">
                  {contentToPublishType === "idea" ? (
                    <Sparkles className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  )}
                  <Badge variant="outline" className="text-xs">
                    {contentToPublishType === "idea" ? "Content Idea" : "Production Brief"}
                  </Badge>
                </div>
                <h4 className="font-medium mb-1">{contentToPublish.title}</h4>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {contentToPublishType === "idea"
                    ? (contentToPublish as ContentIdea).description
                    : (contentToPublish as ProductionBrief).script_outline}
                </p>
              </div>
            )}

            {!publishResult ? (
              <>
                {/* Platform Selection */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Select Platform</label>
                  {connectedPlatforms.length === 0 ? (
                    <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                      <div className="flex items-center gap-2 text-yellow-400">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm">No platforms connected</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Connect a platform from the dashboard to publish content
                      </p>
                    </div>
                  ) : (
                    <Select
                      value={selectedPlatform}
                      onValueChange={(v) => setSelectedPlatform(v as Platform)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {connectedPlatforms.map((p) => {
                          const PlatformIcon = platformIcons[p.platform];
                          return (
                            <SelectItem key={p.platform} value={p.platform}>
                              <div className="flex items-center gap-2">
                                <PlatformIcon className={`h-4 w-4 ${platformColors[p.platform]}`} />
                                {p.account_name}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Schedule Option */}
                {selectedPlatform && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Schedule (Optional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-md border bg-background text-sm"
                        min={new Date().toISOString().split("T")[0]}
                      />
                      <input
                        type="time"
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="w-28 px-3 py-2 rounded-md border bg-background text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* Publish Button */}
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={closePublishModal}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handlePublish}
                    disabled={!selectedPlatform || isPublishing}
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Publishing...
                      </>
                    ) : scheduleDate && scheduleTime ? (
                      <>
                        <Calendar className="h-4 w-4 mr-2" />
                        Schedule
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Publish Now
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Result */}
                <div
                  className={`p-4 rounded-lg border ${
                    publishResult.success
                      ? "bg-emerald-500/10 border-emerald-500/20"
                      : "bg-red-500/10 border-red-500/20"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {publishResult.success ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-400" />
                    )}
                    <span className="font-medium">
                      {publishResult.success ? "Published Successfully!" : "Publishing Failed"}
                    </span>
                  </div>
                  {publishResult.simulated && (
                    <p className="text-xs text-yellow-400 mt-2">
                      Note: This was a simulated publish. Connect real OAuth credentials to publish to actual platforms.
                    </p>
                  )}
                  {publishResult.error && (
                    <p className="text-sm text-red-400 mt-2">{publishResult.error}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={closePublishModal}>
                    Close
                  </Button>
                  {publishResult.postUrl && (
                    <Button
                      onClick={() => window.open(publishResult.postUrl, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Post
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
