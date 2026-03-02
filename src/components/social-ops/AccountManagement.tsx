"use client";

import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Pause,
  Play,
  ExternalLink,
  Target,
  DollarSign,
  Sparkles,
  Wand2,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import type { AccountProfile, Platform } from "@/types/social-ops";

// Name generation based on niche keywords
function generateAccountNames(niche: string): { professional: string[]; trendy: string[]; edgy: string[] } {
  const cleanNiche = niche.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  const nicheWords = cleanNiche.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const mainWord = nicheWords[0] || "Creator";
  
  return {
    professional: [
      `${mainWord} Pro`,
      `${mainWord} Academy`,
      `${mainWord} Mastery`,
      `${mainWord} Institute`,
      `${mainWord} Experts`,
    ],
    trendy: [
      `${mainWord} Daily`,
      `${mainWord} Vibes`,
      `The ${mainWord} Hub`,
      `${mainWord} Zone`,
      `${mainWord} Life`,
    ],
    edgy: [
      `${mainWord} Unleashed`,
      `${mainWord} Raw`,
      `${mainWord} Underground`,
      `${mainWord} X`,
      `Real ${mainWord}`,
    ],
  };
}

export function AccountManagement() {
  const {
    accounts,
    nicheCandidates,
    config,
    addAccount,
    updateAccount,
    deleteAccount,
    selectAccount,
    selectedAccount,
    addEvent,
    isAccountDialogOpen,
    openAccountDialog,
    closeAccountDialog,
    accountDialogPrefill,
  } = useSocialOpsStore();

  const [isCreating, setIsCreating] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountProfile | null>(null);
  const [formData, setFormData] = useState({
    platform: "youtube" as Platform,
    account_name: "",
    assigned_niche: "",
    target_audience: "",
    positioning_angle: "",
    monetization_model: "",
  });

  const approvedNiches = nicheCandidates.filter((n) => n.mvp_recommendation);
  const [selectedNameStyle, setSelectedNameStyle] = useState<"professional" | "trendy" | "edgy">("professional");

  // Memoize suggested names based on current form niche
  const suggestedNames = formData.assigned_niche && !editingAccount
    ? generateAccountNames(formData.assigned_niche)
    : null;

  const handleNicheSelect = (nicheName: string) => {
    const names = generateAccountNames(nicheName);
    setFormData(prev => ({
      ...prev,
      assigned_niche: nicheName,
      account_name: prev.account_name || names.professional[0],
    }));
  };

  const handleNameSelect = (name: string) => {
    setFormData({ ...formData, account_name: name });
  };

  const handleSubmit = () => {
    if (!formData.account_name || !formData.platform) return;

    if (editingAccount) {
      updateAccount(editingAccount.id, formData);
      addEvent(createEvent("ACCOUNT_CREATED", `Account "${formData.account_name}" updated`, {
        account_name: formData.account_name,
        platform: formData.platform,
        severity: "SUCCESS",
      }));
      setEditingAccount(null);
    } else {
      const newAccount: AccountProfile = {
        id: generateId(),
        ...formData,
        status: "ACTIVE",
        created_at: new Date().toISOString(),
      };
      addAccount(newAccount);
      addEvent(createEvent("ACCOUNT_CREATED", `New account "${formData.account_name}" created`, {
        account_name: formData.account_name,
        platform: formData.platform,
        assigned_niche: formData.assigned_niche,
        severity: "SUCCESS",
        next_action: "Generate brand kit for new account",
      }));
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      platform: "youtube",
      account_name: "",
      assigned_niche: "",
      target_audience: "",
      positioning_angle: "",
      monetization_model: "",
    });
    setIsCreating(false);
    setEditingAccount(null);
    closeAccountDialog();
  };

  const handleEdit = (account: AccountProfile) => {
    setEditingAccount(account);
    setFormData({
      platform: account.platform,
      account_name: account.account_name,
      assigned_niche: account.assigned_niche,
      target_audience: account.target_audience,
      positioning_angle: account.positioning_angle,
      monetization_model: account.monetization_model,
    });
    setIsCreating(true);
    openAccountDialog();
  };

  const handleToggleStatus = (account: AccountProfile) => {
    const newStatus = account.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    updateAccount(account.id, { status: newStatus });
    addEvent(createEvent(
      newStatus === "ACTIVE" ? "ACCOUNT_ACTIVATED" : "ACCOUNT_PAUSED",
      `Account "${account.account_name}" ${newStatus.toLowerCase()}`,
      { account_name: account.account_name, severity: "INFO" }
    ));
  };

  const handleDelete = (account: AccountProfile) => {
    deleteAccount(account.id);
    addEvent(createEvent("ACCOUNT_CREATED", `Account "${account.account_name}" deleted`, {
      account_name: account.account_name,
      severity: "WARNING",
    }));
  };

  const handleOpenCreate = (prefill?: { platform?: Platform; niche?: string; accountName?: string }) => {
    const names = prefill?.niche ? generateAccountNames(prefill.niche) : null;
    setFormData({
      platform: prefill?.platform || "youtube",
      account_name: prefill?.accountName || prefill?.niche ? names?.professional[0] || "" : "",
      assigned_niche: prefill?.niche || "",
      target_audience: "",
      positioning_angle: "",
      monetization_model: "",
    });
    setEditingAccount(null);
    setIsCreating(true);
    openAccountDialog(prefill);
  };

  return (
    <div className="space-y-6">
      {/* Account Creation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Account Management
              </CardTitle>
              <CardDescription>Create and manage platform accounts</CardDescription>
            </div>
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 mr-2" />
              New Account
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Account Creation/Edit Dialog */}
      <Dialog open={isAccountDialogOpen || isCreating} onOpenChange={(open) => {
        if (!open) resetForm();
        else setIsCreating(true);
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAccount ? "Edit Account" : "Create New Account"}
            </DialogTitle>
            <DialogDescription>
              {editingAccount
                ? "Update account details"
                : "Set up a new platform account with niche assignment"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 mt-4">
            {/* Platform Selection */}
            <div className="space-y-2">
              <Label>Platform</Label>
              <Select
                value={formData.platform}
                onValueChange={(value) =>
                  setFormData({ ...formData, platform: value as Platform })
                }
              >
                <SelectTrigger>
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
            </div>

            {/* Account Name with Suggestions */}
            <div className="space-y-2">
              <Label>Account Name</Label>
              <Input
                value={formData.account_name}
                onChange={(e) =>
                  setFormData({ ...formData, account_name: e.target.value })
                }
                placeholder="My Channel Name"
              />
              {suggestedNames && !editingAccount && (
                <div className="space-y-2 mt-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-xs">Suggestions:</Label>
                    <div className="flex gap-1">
                      {(["professional", "trendy", "edgy"] as const).map((style) => (
                        <Button
                          key={style}
                          variant={selectedNameStyle === style ? "default" : "outline"}
                          size="sm"
                          className="text-xs h-6"
                          onClick={() => setSelectedNameStyle(style)}
                        >
                          {style}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {suggestedNames[selectedNameStyle].map((name, idx) => (
                      <Button
                        key={idx}
                        variant="outline"
                        size="sm"
                        className={`text-xs h-7 ${
                          formData.account_name === name ? "border-primary bg-primary/10" : ""
                        }`}
                        onClick={() => handleNameSelect(name)}
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Niche Selection */}
            <div className="space-y-2 col-span-2">
              <Label>Assigned Niche</Label>
              {approvedNiches.length > 0 ? (
                <div className="space-y-2">
                  <Select
                    value={formData.assigned_niche}
                    onValueChange={handleNicheSelect}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an approved niche" />
                    </SelectTrigger>
                    <SelectContent>
                      {approvedNiches.map((niche) => (
                        <SelectItem key={niche.id} value={niche.name}>
                          <div className="flex items-center justify-between gap-4">
                            <span>{niche.name}</span>
                            <span className="text-xs text-muted-foreground">
                              PI: {niche.probability_index}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    <Sparkles className="h-3 w-3 inline mr-1" />
                    Selecting a niche will auto-generate name suggestions
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    value={formData.assigned_niche}
                    onChange={(e) => {
                      setFormData({ ...formData, assigned_niche: e.target.value });
                    }}
                    placeholder="Enter niche manually (no approved niches yet)"
                  />
                  <p className="text-xs text-yellow-500 flex items-center gap-1">
                    <Wand2 className="h-3 w-3" />
                    Run RESEARCHER agent to get approved niches
                  </p>
                </div>
              )}
            </div>

            {/* Target Audience */}
            <div className="space-y-2 col-span-2">
              <Label>Target Audience</Label>
              <Textarea
                value={formData.target_audience}
                onChange={(e) =>
                  setFormData({ ...formData, target_audience: e.target.value })
                }
                placeholder="Describe your target audience..."
                rows={2}
              />
            </div>

            {/* Positioning Angle */}
            <div className="space-y-2">
              <Label>Positioning Angle</Label>
              <Input
                value={formData.positioning_angle}
                onChange={(e) =>
                  setFormData({ ...formData, positioning_angle: e.target.value })
                }
                placeholder="Unique value proposition"
              />
            </div>

            {/* Monetization Model */}
            <div className="space-y-2">
              <Label>Monetization Model</Label>
              <Select
                value={formData.monetization_model}
                onValueChange={(value) =>
                  setFormData({ ...formData, monetization_model: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {config.monetization_constraints.allow_ads && (
                    <SelectItem value="ads">Platform Ads</SelectItem>
                  )}
                  {config.monetization_constraints.allow_affiliates && (
                    <SelectItem value="affiliates">Affiliate Marketing</SelectItem>
                  )}
                  {config.monetization_constraints.allow_sponsorships && (
                    <SelectItem value="sponsorships">Sponsorships</SelectItem>
                  )}
                  {config.monetization_constraints.allow_digital_products && (
                    <SelectItem value="products">Digital Products</SelectItem>
                  )}
                  {config.monetization_constraints.allow_services && (
                    <SelectItem value="services">Services</SelectItem>
                  )}
                  <SelectItem value="mixed">Mixed Revenue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={resetForm}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!formData.account_name || !formData.assigned_niche}>
              {editingAccount ? "Update Account" : "Create Account"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Accounts Table */}
      <Card>
        <CardContent className="pt-6">
          {accounts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No accounts created yet</p>
              <p className="text-sm mb-4">Create your first account to get started</p>
              <Button onClick={handleOpenCreate}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Account
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Account</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Niche</TableHead>
                    <TableHead>Monetization</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => (
                    <TableRow key={account.id} className="group">
                      <TableCell>
                        <div>
                          <p className="font-medium">{account.account_name}</p>
                          {account.target_audience && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {account.target_audience}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {account.platform}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Target className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{account.assigned_niche || "-"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="capitalize text-sm">
                        {account.monetization_model || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={account.status === "ACTIVE" ? "default" : "outline"}
                          className={
                            account.status === "ACTIVE"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : ""
                          }
                        >
                          {account.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">
                            ${account.revenue_model?.scenarios.base.total.toLocaleString() || 0}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => selectAccount(account)}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(account)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleToggleStatus(account)}
                          >
                            {account.status === "ACTIVE" ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-400"
                            onClick={() => handleDelete(account)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Selected Account Details */}
      {selectedAccount && (
        <Card className="bg-gradient-to-r from-purple-500/10 to-cyan-500/10 border-purple-500/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Selected Account: {selectedAccount.account_name}</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => selectAccount(null)}>
                Clear Selection
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Platform</p>
                <p className="font-medium capitalize">{selectedAccount.platform}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Niche</p>
                <p className="font-medium">{selectedAccount.assigned_niche || "Not assigned"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Monetization</p>
                <p className="font-medium capitalize">{selectedAccount.monetization_model || "Not set"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge
                  variant={selectedAccount.status === "ACTIVE" ? "default" : "outline"}
                  className={
                    selectedAccount.status === "ACTIVE"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : ""
                  }
                >
                  {selectedAccount.status}
                </Badge>
              </div>
            </div>
            {selectedAccount.positioning_angle && (
              <div className="mt-4">
                <p className="text-muted-foreground text-sm">Positioning</p>
                <p className="text-sm mt-1">{selectedAccount.positioning_angle}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
