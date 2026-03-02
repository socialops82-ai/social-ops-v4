"use client";

import { useSocialOpsStore, createEvent } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  Palette,
  Type,
  Hash,
  MessageSquare,
  Target,
  Copy,
  Check,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import type { BrandKit } from "@/types/social-ops";

interface BrandKitDisplayProps {
  brandKit: BrandKit;
}

function BrandKitDisplay({ brandKit }: BrandKitDisplayProps) {
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(id);
    setTimeout(() => setCopiedItem(null), 2000);
  };

  return (
    <Tabs defaultValue="names" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="names">Names</TabsTrigger>
        <TabsTrigger value="bios">Bios</TabsTrigger>
        <TabsTrigger value="identity">Identity</TabsTrigger>
        <TabsTrigger value="pillars">Pillars</TabsTrigger>
      </TabsList>

      <TabsContent value="names" className="space-y-4 mt-4">
        {/* Name Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(["professional", "trendy", "edgy"] as const).map((style) => (
            <Card key={style} className="bg-muted/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm capitalize">{style} Names</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {brandKit.name_options[style].map((name, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded bg-background/50 hover:bg-background group"
                  >
                    <span className="text-sm">{name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => copyToClipboard(name, `${style}-${idx}`)}
                    >
                      {copiedItem === `${style}-${idx}` ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Handle Variations */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Hash className="h-4 w-4" />
              Handle Variations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {brandKit.handle_variations.map((handle, idx) => (
                <Badge
                  key={idx}
                  variant="outline"
                  className="cursor-pointer hover:bg-secondary"
                  onClick={() => copyToClipboard(handle, `handle-${idx}`)}
                >
                  {handle}
                  {copiedItem === `handle-${idx}` && (
                    <Check className="h-3 w-3 ml-1 text-emerald-400" />
                  )}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Taglines */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Taglines
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {brandKit.taglines.map((tagline, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded bg-background/50 hover:bg-background group"
                >
                  <span className="text-sm">{tagline}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => copyToClipboard(tagline, `tagline-${idx}`)}
                  >
                    {copiedItem === `tagline-${idx}` ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="bios" className="space-y-4 mt-4">
        {[
          { key: "short" as const, label: "Short (150 chars)" },
          { key: "medium" as const, label: "Medium (300 chars)" },
          { key: "keyword_optimized" as const, label: "Keyword Optimized" },
        ].map(({ key, label }) => (
          <Card key={key} className="bg-muted/30">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{label}</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(brandKit.bios[key], `bio-${key}`)}
                >
                  {copiedItem === `bio-${key}` ? (
                    <Check className="h-3 w-3 text-emerald-400 mr-1" />
                  ) : (
                    <Copy className="h-3 w-3 mr-1" />
                  )}
                  Copy
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{brandKit.bios[key]}</p>
            </CardContent>
          </Card>
        ))}

        {/* Positioning Statement */}
        <Card className="bg-gradient-to-r from-purple-500/10 to-cyan-500/10 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4" />
              Positioning Statement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium">{brandKit.positioning_statement}</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="identity" className="space-y-4 mt-4">
        {/* Color Palette */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Color Palette
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {brandKit.visual_identity.color_palette.map((color, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div
                    className="w-12 h-12 rounded-lg border shadow-sm cursor-pointer"
                    style={{ backgroundColor: color }}
                    onClick={() => copyToClipboard(color, `color-${idx}`)}
                  />
                  <span className="text-xs text-muted-foreground">{color}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Typography */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Type className="h-4 w-4" />
              Typography
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{brandKit.visual_identity.typography}</p>
          </CardContent>
        </Card>

        {/* Visual Direction */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Visual Direction</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Mood Board</p>
              <p className="text-sm">{brandKit.visual_identity.mood_board_description}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Logo Direction</p>
              <p className="text-sm">{brandKit.visual_identity.logo_direction}</p>
            </div>
          </CardContent>
        </Card>

        {/* Voice & Style Guide */}
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Voice & Style Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{brandKit.voice_style_guide}</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="pillars" className="space-y-4 mt-4">
        <Card className="bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Content Pillars</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {brandKit.content_pillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-lg bg-background/50"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-sm font-bold text-white">
                    {idx + 1}
                  </div>
                  <span className="text-sm">{pillar}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

export function BrandKitSection() {
  const { accounts, brandKits, selectedAccount, setBrandKit, addEvent, updateAgentStatus } = useSocialOpsStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");

  const selectedBrandKit = selectedAccountId
    ? brandKits.find((bk) => bk.account_id === selectedAccountId)
    : selectedAccount
    ? brandKits.find((bk) => bk.account_id === selectedAccount.id)
    : null;

  const accountForKit = selectedAccountId
    ? accounts.find((a) => a.id === selectedAccountId)
    : selectedAccount;

  const generateBrandKit = async () => {
    if (!accountForKit?.assigned_niche) return;

    setIsGenerating(true);
    updateAgentStatus("MANAGER", "RUNNING", "Generating brand kit...");

    try {
      const response = await fetch("/api/brand-kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: accountForKit.assigned_niche,
          platform: accountForKit.platform,
          account_id: accountForKit.id,
          target_audience: accountForKit.target_audience,
        }),
      });

      const data = await response.json();

      if (data.success && data.brand_kit) {
        setBrandKit(accountForKit.id, data.brand_kit);
        addEvent(createEvent("BRAND_KIT_CREATED", `Brand kit generated for "${accountForKit.account_name}"`, {
          account_name: accountForKit.account_name,
          assigned_niche: accountForKit.assigned_niche,
          severity: "SUCCESS",
        }));
      }
    } catch (error) {
      console.error("Brand kit generation failed:", error);
      addEvent(createEvent("BRAND_KIT_CREATED", "Failed to generate brand kit", { severity: "ERROR" }));
    } finally {
      setIsGenerating(false);
      updateAgentStatus("MANAGER", "COMPLETED");
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Wand2 className="h-4 w-4" />
                Brand Kit Generator
              </CardTitle>
              <CardDescription>Generate comprehensive branding for accounts</CardDescription>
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
              <Button
                onClick={generateBrandKit}
                disabled={isGenerating || !accountForKit?.assigned_niche}
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Kit
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Brand Kit Display */}
      {selectedBrandKit ? (
        <BrandKitDisplay brandKit={selectedBrandKit} />
      ) : accountForKit ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Wand2 className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">
              {accountForKit.assigned_niche
                ? "No brand kit generated yet"
                : "Account needs an assigned niche first"}
            </p>
            <p className="text-sm mb-4">
              {accountForKit.assigned_niche
                ? "Click 'Generate Kit' to create a comprehensive brand kit"
                : "Select a niche for this account before generating brand kit"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Wand2 className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">Select an account</p>
            <p className="text-sm">Choose an account to view or generate its brand kit</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
