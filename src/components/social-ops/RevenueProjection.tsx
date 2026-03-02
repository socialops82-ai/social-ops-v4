"use client";

import { useSocialOpsStore, createEvent } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  TrendingUp,
  Calculator,
  Play,
  BarChart3,
  PieChart,
} from "lucide-react";
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import type { RevenueBreakdown } from "@/types/social-ops";

interface RevenueAssumptionsInput {
  monthly_views: number;
  ctr_to_link: number;
  conversion_rate: number;
  aov_usd: number;
  affiliate_commission_rate: number;
  rpm_usd: number;
  sponsor_cpm_usd: number;
  product_conversion_rate: number;
  product_price_usd: number;
  service_lead_rate: number;
  service_close_rate: number;
  service_avg_ticket_usd: number;
}

function RevenueBarChart({ scenarios }: { scenarios: { conservative: RevenueBreakdown; base: RevenueBreakdown; aggressive: RevenueBreakdown } }) {
  const data = [
    {
      name: "Conservative",
      Ads: scenarios.conservative.ad_revenue,
      Affiliates: scenarios.conservative.affiliate_revenue,
      Sponsors: scenarios.conservative.sponsor_revenue,
      Products: scenarios.conservative.product_revenue,
      Services: scenarios.conservative.service_revenue,
    },
    {
      name: "Base",
      Ads: scenarios.base.ad_revenue,
      Affiliates: scenarios.base.affiliate_revenue,
      Sponsors: scenarios.base.sponsor_revenue,
      Products: scenarios.base.product_revenue,
      Services: scenarios.base.service_revenue,
    },
    {
      name: "Aggressive",
      Ads: scenarios.aggressive.ad_revenue,
      Affiliates: scenarios.aggressive.affiliate_revenue,
      Sponsors: scenarios.aggressive.sponsor_revenue,
      Products: scenarios.aggressive.product_revenue,
      Services: scenarios.aggressive.service_revenue,
    },
  ];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="name" className="text-xs" />
        <YAxis className="text-xs" tickFormatter={(value) => `$${value}`} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
          formatter={(value: number) => [`$${value.toFixed(2)}`, ""]}
        />
        <Legend />
        <Bar dataKey="Ads" stackId="a" fill="#8b5cf6" />
        <Bar dataKey="Affiliates" stackId="a" fill="#06b6d4" />
        <Bar dataKey="Sponsors" stackId="a" fill="#10b981" />
        <Bar dataKey="Products" stackId="a" fill="#f59e0b" />
        <Bar dataKey="Services" stackId="a" fill="#ef4444" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function RevenueLineChart() {
  // 12-month projection data
  const data = Array.from({ length: 12 }, (_, i) => ({
    month: `Month ${i + 1}`,
    Conservative: 100 * Math.pow(1.05, i),
    Base: 150 * Math.pow(1.08, i),
    Aggressive: 200 * Math.pow(1.12, i),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="month" className="text-xs" />
        <YAxis className="text-xs" tickFormatter={(value) => `$${value}`} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
          }}
          formatter={(value: number) => [`$${value.toFixed(2)}`, ""]}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="Conservative"
          stroke="#8b5cf6"
          strokeWidth={2}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="Base"
          stroke="#06b6d4"
          strokeWidth={2}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="Aggressive"
          stroke="#10b981"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RevenueProjectionSection() {
  const {
    accounts,
    revenueProjections,
    config,
    selectedAccount,
    setRevenueProjection,
    addEvent,
    updateAgentStatus,
  } = useSocialOpsStore();

  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [isCalculating, setIsCalculating] = useState(false);
  const [assumptions, setAssumptions] = useState<RevenueAssumptionsInput>({
    monthly_views: 50000,
    ctr_to_link: 0.02,
    conversion_rate: 0.02,
    aov_usd: 50,
    affiliate_commission_rate: 0.1,
    rpm_usd: 3,
    sponsor_cpm_usd: 25,
    product_conversion_rate: 0.005,
    product_price_usd: 29,
    service_lead_rate: 0.001,
    service_close_rate: 0.2,
    service_avg_ticket_usd: 500,
  });

  const accountForProjection = selectedAccountId
    ? accounts.find((a) => a.id === selectedAccountId)
    : selectedAccount;

  const selectedProjection = accountForProjection
    ? revenueProjections.find((rp) => rp.account_id === accountForProjection.id)
    : null;

  const calculateProjection = async () => {
    if (!accountForProjection) return;

    setIsCalculating(true);
    updateAgentStatus("MANAGER", "RUNNING", "Calculating revenue projections...");

    try {
      const response = await fetch("/api/revenue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account_id: accountForProjection.id,
          monthly_views: assumptions.monthly_views,
          assumptions,
          monetization_constraints: config.monetization_constraints,
        }),
      });

      const data = await response.json();

      if (data.success && data.projection) {
        setRevenueProjection(accountForProjection.id, data.projection);
        addEvent(createEvent("REVENUE_MODEL_INITIALIZED", `Revenue projection calculated for "${accountForProjection.account_name}"`, {
          account_name: accountForProjection.account_name,
          severity: "SUCCESS",
        }));
      }
    } catch (error) {
      console.error("Revenue calculation failed:", error);
      addEvent(createEvent("REVENUE_MODEL_INITIALIZED", "Failed to calculate revenue projection", { severity: "ERROR" }));
    } finally {
      setIsCalculating(false);
      updateAgentStatus("MANAGER", "COMPLETED");
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Selector & Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Revenue Projection Calculator
              </CardTitle>
              <CardDescription>Calculate potential revenue scenarios</CardDescription>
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
                      {account.account_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={calculateProjection} disabled={isCalculating || !accountForProjection}>
                {isCalculating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Calculate
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Monthly Views</Label>
              <Input
                type="number"
                value={assumptions.monthly_views}
                onChange={(e) => setAssumptions({ ...assumptions, monthly_views: Number(e.target.value) })}
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">CTR to Link (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={assumptions.ctr_to_link * 100}
                onChange={(e) => setAssumptions({ ...assumptions, ctr_to_link: Number(e.target.value) / 100 })}
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Conversion Rate (%)</Label>
              <Input
                type="number"
                step="0.01"
                value={assumptions.conversion_rate * 100}
                onChange={(e) => setAssumptions({ ...assumptions, conversion_rate: Number(e.target.value) / 100 })}
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">RPM ($)</Label>
              <Input
                type="number"
                step="0.1"
                value={assumptions.rpm_usd}
                onChange={(e) => setAssumptions({ ...assumptions, rpm_usd: Number(e.target.value) })}
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Sponsor CPM ($)</Label>
              <Input
                type="number"
                value={assumptions.sponsor_cpm_usd}
                onChange={(e) => setAssumptions({ ...assumptions, sponsor_cpm_usd: Number(e.target.value) })}
                className="h-8"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Product Price ($)</Label>
              <Input
                type="number"
                value={assumptions.product_price_usd}
                onChange={(e) => setAssumptions({ ...assumptions, product_price_usd: Number(e.target.value) })}
                className="h-8"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Revenue Display */}
      {selectedProjection ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Conservative (P25)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${selectedProjection.scenarios.conservative.total.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">per month</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-cyan-500/10 to-cyan-600/5 border-cyan-500/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Base (P50)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${selectedProjection.scenarios.base.total.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">per month</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Aggressive (P75)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${selectedProjection.scenarios.aggressive.total.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">per month</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Revenue Breakdown by Scenario
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RevenueBarChart scenarios={selectedProjection.scenarios} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  12-Month Growth Projection
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RevenueLineChart />
              </CardContent>
            </Card>
          </div>

          {/* Detailed Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <PieChart className="h-4 w-4" />
                Detailed Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Revenue Stream</TableHead>
                    <TableHead className="text-right">Conservative</TableHead>
                    <TableHead className="text-right">Base</TableHead>
                    <TableHead className="text-right">Aggressive</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-purple-500" />
                      Ad Revenue
                    </TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.ad_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.ad_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.ad_revenue.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-cyan-500" />
                      Affiliate Revenue
                    </TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.affiliate_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.affiliate_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.affiliate_revenue.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-emerald-500" />
                      Sponsor Revenue
                    </TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.sponsor_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.sponsor_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.sponsor_revenue.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-amber-500" />
                      Product Revenue
                    </TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.product_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.product_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.product_revenue.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded bg-red-500" />
                      Service Revenue
                    </TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.service_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.service_revenue.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.service_revenue.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.conservative.total.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.base.total.toFixed(2)}</TableCell>
                    <TableCell className="text-right">${selectedProjection.scenarios.aggressive.total.toFixed(2)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <DollarSign className="h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">
              {accountForProjection ? "No projection calculated yet" : "Select an account"}
            </p>
            <p className="text-sm mb-4">
              {accountForProjection
                ? "Set your assumptions and click Calculate to generate projections"
                : "Choose an account to calculate revenue projections"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
