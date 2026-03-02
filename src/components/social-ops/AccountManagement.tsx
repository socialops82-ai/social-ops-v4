"use client";

// Updated: Force refresh for deployment - v2
import { useSocialOpsStore, createEvent, generateId } from "@/store/social-ops-store";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  ExternalLink,
  Unlink,
  RefreshCw,
  Youtube,
  Instagram,
  Twitter,
  Music2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Link2,
} from "lucide-react";
import type { Platform, PlatformConnection } from "@/types/social-ops";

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

const platformBgColors: Record<Platform, string> = {
  youtube: "bg-red-500/20",
  tiktok: "bg-pink-500/20",
  instagram: "bg-purple-500/20",
  x: "bg-blue-400/20",
};

export function AccountManagement() {
  const {
    platformConnections,
    disconnectPlatform,
    addEvent,
  } = useSocialOpsStore();

  const connectedAccounts = platformConnections.filter((p) => p.connected);

  const handleDisconnect = (platform: Platform) => {
    disconnectPlatform(platform);
    addEvent(createEvent("ACCOUNT_PAUSED", `Disconnected ${platform} account`, {
      platform,
      severity: "WARNING",
    }));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Connected Real Accounts
              </CardTitle>
              <CardDescription>
                Your OAuth-connected social media accounts
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-sm">
              {connectedAccounts.length} of 4 connected
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Connected Accounts */}
      <Card>
        <CardContent className="pt-6">
          {connectedAccounts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Link2 className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No accounts connected</p>
              <p className="text-sm mb-4">
                Connect your real social media accounts from the Dashboard
              </p>
              <Button onClick={() => window.location.href = "/"}>
                Go to Dashboard
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Platform</TableHead>
                    <TableHead>Account Name</TableHead>
                    <TableHead>Account ID</TableHead>
                    <TableHead>Connected At</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {connectedAccounts.map((connection) => {
                    const PlatformIcon = platformIcons[connection.platform];
                    const platformColor = platformColors[connection.platform];
                    const platformBg = platformBgColors[connection.platform];

                    return (
                      <TableRow key={connection.platform} className="group">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`p-2 rounded ${platformBg}`}>
                              <PlatformIcon className={`h-4 w-4 ${platformColor}`} />
                            </div>
                            <span className="font-medium capitalize">{connection.platform}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{connection.account_name || "Unknown"}</p>
                            {connection.avatar_url && (
                              <img
                                src={connection.avatar_url}
                                alt={connection.account_name}
                                className="w-6 h-6 rounded-full"
                              />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {connection.account_id || "N/A"}
                          </code>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {connection.connected_at ? formatDate(connection.connected_at) : "N/A"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-emerald-500/20 text-emerald-400">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Connected
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {connection.profile_url && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => window.open(connection.profile_url, "_blank")}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-400 hover:text-red-300"
                              onClick={() => handleDisconnect(connection.platform)}
                            >
                              <Unlink className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connection Instructions */}
      <Card className="bg-muted/30">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            How to Connect More Accounts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              To connect your real social media accounts:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
              <li>Go to the <strong className="text-foreground">Dashboard</strong></li>
              <li>Find the <strong className="text-foreground">"Connect Your Real Accounts"</strong> section</li>
              <li>Click <strong className="text-foreground">"Connect"</strong> on your desired platform</li>
              <li>You'll be redirected to login with your real account</li>
              <li>Authorize the app to connect your account</li>
            </ol>
            <div className="mt-4 p-3 rounded bg-yellow-500/10 border border-yellow-500/20">
              <p className="text-yellow-400 text-xs">
                <strong>Note:</strong> For real OAuth connections, you need to configure OAuth credentials in your .env.local file.
                Click "Connect" on any platform to see the setup instructions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Platform Status Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(["youtube", "tiktok", "instagram", "x"] as Platform[]).map((platform) => {
          const PlatformIcon = platformIcons[platform];
          const platformColor = platformColors[platform];
          const platformBg = platformBgColors[platform];
          const connection = platformConnections.find((p) => p.platform === platform);
          const isConnected = connection?.connected;

          return (
            <div
              key={platform}
              className={`p-4 rounded-lg border-2 transition-all ${
                isConnected
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : "border-dashed border-muted-foreground/30"
              }`}
            >
              <div className="flex flex-col items-center text-center gap-2">
                <div className={`p-3 rounded-full ${isConnected ? "bg-emerald-500/20" : platformBg}`}>
                  <PlatformIcon className={`h-6 w-6 ${isConnected ? "text-emerald-400" : platformColor}`} />
                </div>
                <p className="font-medium capitalize">{platform}</p>
                {isConnected ? (
                  <Badge className="bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    Not Connected
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
