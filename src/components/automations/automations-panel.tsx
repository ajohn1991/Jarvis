"use client";

import { useState, useEffect } from "react";
import { Zap, Clock, CheckCircle, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface AutomationRule {
  id: string;
  key: string;
  name: string;
  description: string | null;
  trigger_event: string;
  delay_hours: number;
  channel: string;
  is_active: boolean;
}

interface ScheduledItem {
  id: string;
  entity_type: string;
  entity_id: string;
  scheduled_for: string;
  status: string;
  rule: { name: string; key: string } | null;
}

interface LogItem {
  id: string;
  automation_key: string;
  status: string;
  trigger_entity: string | null;
  created_at: string;
  error_message: string | null;
}

export function AutomationsPanel() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledItem[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/automations")
      .then((r) => r.json())
      .then((data) => {
        setRules(data.rules ?? []);
        setScheduled(data.scheduled ?? []);
        setLogs(data.logs ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-500">Loading automations...</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            Automation Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rules.length === 0 ? (
            <p className="text-sm text-slate-500">
              No rules found. Run migration 002_phase2_integrations.sql.
            </p>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 p-4"
              >
                <div>
                  <p className="font-medium text-slate-200">{rule.name}</p>
                  <p className="text-xs text-slate-500">
                    {rule.trigger_event.replace(/_/g, " ")} ·{" "}
                    {rule.delay_hours > 0
                      ? `after ${rule.delay_hours}h`
                      : "immediately"}{" "}
                    · {rule.channel}
                  </p>
                  {rule.description && (
                    <p className="mt-1 text-xs text-slate-400">{rule.description}</p>
                  )}
                </div>
                <Badge
                  className={
                    rule.is_active
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                      : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                  }
                >
                  {rule.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-sky-400" />
            Scheduled ({scheduled.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {scheduled.length === 0 ? (
            <p className="text-sm text-slate-500">No pending automations.</p>
          ) : (
            scheduled.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 px-4 py-3 text-sm"
              >
                <span className="text-slate-300">
                  {item.rule?.name ?? item.rule?.key} → {item.entity_type}
                </span>
                <span className="text-xs text-slate-500">
                  {formatDateTime(item.scheduled_for)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">No automation logs yet.</p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center gap-3 rounded-lg border border-slate-800 px-4 py-3 text-sm"
              >
                {log.status === "success" ? (
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-slate-300">{log.automation_key}</span>
                <span className="ml-auto text-xs text-slate-500">
                  {formatDateTime(log.created_at)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
