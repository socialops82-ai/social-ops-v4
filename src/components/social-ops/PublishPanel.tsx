"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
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
  AlertTriangle,
  FileText,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import type { Platform, ContentIdea, ProductionBrief, PublishedContent } from "@/types/social-ops";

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

interface PublishModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  content: ContentIdea | ProductionBrief | null;
  contentType: "idea" | "brief";
}

function PublishModal({ open, onOpenChange, content, contentType }: PublishModalProps) {
  const { platformConnections, addPublishedContent, addEvent } = useSocialOpsStore();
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

  const handlePublish = async () => {
    if (!content || !selectedPlatform) return;

    setIsPublishing(true);
    setPublishResult(null);

    const connection = platformConnections.find((p) => p.platform === selectedPlatform);

    try {
      const publishContent = {
        title: content.title,
        description: contentType === "idea"
          ? `${(content as ContentIdea).description}\n\nHook: ${(content as ContentIdea).hook}`
          : (content as ProductionBrief).script_outline,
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
          content_type: contentType,
          original_id: content.id,
          title: content.title,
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

  const handleClose = () => {
    setPublishResult(null);
    setSelectedPlatform("");
    setScheduleDate("");
    setScheduleTime("");
    onOpenChange(false);
  };

  if (!content) return null;

  const Icon = contentType === "idea" ? Sparkles : FileText;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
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
          <div className="p-3 rounded-lg bg-muted/50 border">
            <div className="flex items-center gap-2 mb-2">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline" className="text-xs">
                {contentType === "idea" ? "Content Idea" : "Production Brief"}
              </Badge>
            </div>
            <h4 className="font-medium mb-1">{content.title}</h4>
            <p className="text-sm text-muted-foreground line-clamp-3">
              {contentType === "idea"
                ? (content as ContentIdea).description
                : (content as ProductionBrief).script_outline}
            </p>
          </div>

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
                <Button variant="outline" onClick={handleClose}>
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
                <Button variant="outline" onClick={handleClose}>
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
  );
}

export function PublishPanel() {
  const { publishedContent, contentIdeas, productionBriefs } = useSocialOpsStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<ContentIdea | ProductionBrief | null>(null);
  const [selectedContentType, setSelectedContentType] = useState<"idea" | "brief">("idea");

  const openPublishModal = (content: ContentIdea | ProductionBrief, type: "idea" | "brief") => {
    setSelectedContent(content);
    setSelectedContentType(type);
    setModalOpen(true);
  };

  const recentPublished = publishedContent.slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Quick Publish Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="h-4 w-4" />
            Quick Publish
          </CardTitle>
          <CardDescription>
            Select content to publish to your connected platforms
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Content Ideas */}
            <div>
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                Content Ideas ({contentIdeas.length})
              </h4>
              <ScrollArea className="h-[200px] pr-2">
                {contentIdeas.length > 0 ? (
                  <div className="space-y-2">
                    {contentIdeas.slice(0, 5).map((idea) => (
                      <div
                        key={idea.id}
                        className="p-2 rounded border bg-muted/30 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{idea.title}</p>
                          <p className="text-xs text-muted-foreground">{idea.format}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openPublishModal(idea, "idea")}
                        >
                          <Send className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No content ideas yet
                  </p>
                )}
              </ScrollArea>
            </div>

            {/* Production Briefs */}
            <div>
              <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4 text-cyan-400" />
                Production Briefs ({productionBriefs.length})
              </h4>
              <ScrollArea className="h-[200px] pr-2">
                {productionBriefs.length > 0 ? (
                  <div className="space-y-2">
                    {productionBriefs.slice(0, 5).map((brief) => (
                      <div
                        key={brief.id}
                        className="p-2 rounded border bg-muted/30 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{brief.title}</p>
                          <p className="text-xs text-muted-foreground">{brief.duration}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openPublishModal(brief, "brief")}
                        >
                          <Send className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No production briefs yet
                  </p>
                )}
              </ScrollArea>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Published Content History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Publish History
          </CardTitle>
          <CardDescription>
            Track your published and scheduled content
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentPublished.length > 0 ? (
            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {recentPublished.map((item) => {
                  const PlatformIcon = platformIcons[item.platform];
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-lg border bg-muted/30 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded bg-muted">
                          <PlatformIcon className={`h-4 w-4 ${platformColors[item.platform]}`} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{item.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className={`text-xs ${
                                item.status === "published"
                                  ? "border-emerald-500 text-emerald-400"
                                  : item.status === "scheduled"
                                  ? "border-yellow-500 text-yellow-400"
                                  : "border-red-500 text-red-400"
                              }`}
                            >
                              {item.status}
                            </Badge>
                            {item.simulated && (
                              <Badge variant="outline" className="text-xs border-purple-500 text-purple-400">
                                Simulated
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {item.published_at
                                ? new Date(item.published_at).toLocaleString()
                                : item.scheduled_for
                                ? `Scheduled: ${new Date(item.scheduled_for).toLocaleString()}`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      {item.post_url && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => window.open(item.post_url, "_blank")}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Send className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No content published yet</p>
              <p className="text-xs">Select content above to publish</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Publish Modal */}
      <PublishModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        content={selectedContent}
        contentType={selectedContentType}
      />
    </div>
  );
}
