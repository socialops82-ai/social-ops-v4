"use client";

import { useSocialOpsStore } from "@/store/social-ops-store";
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
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Trash2,
  Filter,
} from "lucide-react";
import { useState } from "react";
import type { SystemEvent } from "@/types/social-ops";

function getSeverityIcon(severity: SystemEvent["severity"]) {
  switch (severity) {
    case "SUCCESS":
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    case "WARNING":
      return <AlertTriangle className="h-4 w-4 text-yellow-400" />;
    case "ERROR":
      return <XCircle className="h-4 w-4 text-red-400" />;
    default:
      return <Info className="h-4 w-4 text-blue-400" />;
  }
}

function getSeverityColor(severity: SystemEvent["severity"]) {
  switch (severity) {
    case "SUCCESS":
      return "border-emerald-500/20 bg-emerald-500/5";
    case "WARNING":
      return "border-yellow-500/20 bg-yellow-500/5";
    case "ERROR":
      return "border-red-500/20 bg-red-500/5";
    default:
      return "border-blue-500/20 bg-blue-500/5";
  }
}

export function EventsLog() {
  const { events, clearEvents } = useSocialOpsStore();
  const [filter, setFilter] = useState<string>("all");

  const filteredEvents = events.filter((event) => {
    if (filter === "all") return true;
    if (filter === "success") return event.severity === "SUCCESS";
    if (filter === "warning") return event.severity === "WARNING";
    if (filter === "error") return event.severity === "ERROR";
    if (filter === "info") return event.severity === "INFO";
    return true;
  });

  const eventStats = {
    total: events.length,
    success: events.filter((e) => e.severity === "SUCCESS").length,
    warning: events.filter((e) => e.severity === "WARNING").length,
    error: events.filter((e) => e.severity === "ERROR").length,
    info: events.filter((e) => e.severity === "INFO").length,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-muted/30">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{eventStats.total}</p>
            <p className="text-xs text-muted-foreground">Total Events</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{eventStats.success}</p>
            <p className="text-xs text-muted-foreground">Success</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-500/5 border-blue-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{eventStats.info}</p>
            <p className="text-xs text-muted-foreground">Info</p>
          </CardContent>
        </Card>
        <Card className="bg-yellow-500/5 border-yellow-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{eventStats.warning}</p>
            <p className="text-xs text-muted-foreground">Warnings</p>
          </CardContent>
        </Card>
        <Card className="bg-red-500/5 border-red-500/20">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{eventStats.error}</p>
            <p className="text-xs text-muted-foreground">Errors</p>
          </CardContent>
        </Card>
      </div>

      {/* Event Log */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Event Log
              </CardTitle>
              <CardDescription>System activity and audit trail</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Warnings</SelectItem>
                  <SelectItem value="error">Errors</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={clearEvents}
                disabled={events.length === 0}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredEvents.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No events recorded</p>
              <p className="text-sm">
                {filter !== "all"
                  ? "Try changing the filter"
                  : "Events will appear here as system operations occur"}
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[600px] pr-4">
              <div className="space-y-3">
                {filteredEvents.map((event) => (
                  <div
                    key={event.id}
                    className={`p-4 rounded-lg border ${getSeverityColor(event.severity)}`}
                  >
                    <div className="flex items-start gap-3">
                      {getSeverityIcon(event.severity)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <Badge variant="outline" className="text-xs">
                            {event.type}
                          </Badge>
                          {event.platform && (
                            <Badge variant="secondary" className="text-xs capitalize">
                              {event.platform}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(event.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="font-medium text-sm">{event.summary}</p>
                        {event.assigned_niche && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Niche: {event.assigned_niche}
                          </p>
                        )}
                        {event.next_action && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Next: {event.next_action}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
