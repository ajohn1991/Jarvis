"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Calendar,
  RefreshCw,
  Link2,
  Unlink,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";

interface GoogleStatus {
  connected: boolean;
  account_email: string | null;
}

export function IntegrationsPanel() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const connected = searchParams.get("connected");
    const error = searchParams.get("error");
    if (connected === "google") setMessage("Google account connected successfully!");
    if (error) setMessage(`Connection error: ${error}`);
    fetchStatus();
  }, [searchParams]);

  async function fetchStatus() {
    try {
      const res = await fetch("/api/integrations/google/status");
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ connected: false, account_email: null });
    } finally {
      setLoading(false);
    }
  }

  async function connectGoogle() {
    setActionLoading("connect");
    try {
      const res = await fetch("/api/integrations/google/oauth");
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setMessage(data.error ?? "Failed to start OAuth");
    } finally {
      setActionLoading(null);
    }
  }

  async function disconnectGoogle() {
    setActionLoading("disconnect");
    try {
      await fetch("/api/integrations/google/status", { method: "DELETE" });
      setStatus({ connected: false, account_email: null });
      setMessage("Google account disconnected");
    } finally {
      setActionLoading(null);
    }
  }

  async function pollGmail() {
    setActionLoading("gmail");
    try {
      const res = await fetch("/api/integrations/gmail/poll", { method: "POST" });
      const data = await res.json();
      setMessage(`Gmail poll: processed ${data.processed} messages`);
    } catch {
      setMessage("Gmail poll failed — is Google connected?");
    } finally {
      setActionLoading(null);
    }
  }

  async function syncCalendar() {
    setActionLoading("calendar");
    try {
      const res = await fetch("/api/integrations/calendar/sync", { method: "POST" });
      const data = await res.json();
      setMessage(`Calendar sync: ${data.synced} jobs synced`);
    } catch {
      setMessage("Calendar sync failed — is Google connected?");
    } finally {
      setActionLoading(null);
    }
  }

  async function runAutomations() {
    setActionLoading("automations");
    try {
      const res = await fetch("/api/cron/follow-ups", { method: "POST" });
      const data = await res.json();
      setMessage(
        `Automations: ${data.automations?.length ?? 0} processed, ${data.overdue_follow_ups?.length ?? 0} overdue leads queued`
      );
    } catch {
      setMessage("Automation run failed");
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-300">
          <CheckCircle className="h-4 w-4 shrink-0" />
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-sky-400" />
            Google (Gmail + Calendar)
          </CardTitle>
          <CardDescription>
            Connect your Google account for inbound email leads, outbound follow-ups, and calendar sync.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="text-sm text-slate-500">Checking connection...</p>
          ) : status?.connected ? (
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-400" />
                <div>
                  <p className="text-sm font-medium text-slate-200">Connected</p>
                  <p className="text-xs text-slate-400">{status.account_email}</p>
                </div>
              </div>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                Active
              </Badge>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
              <AlertCircle className="h-5 w-5 text-amber-400" />
              <p className="text-sm text-slate-300">Not connected</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {!status?.connected ? (
              <Button onClick={connectGoogle} disabled={actionLoading === "connect"}>
                <Link2 className="h-4 w-4" />
                Connect Google
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={disconnectGoogle}
                disabled={actionLoading === "disconnect"}
              >
                <Unlink className="h-4 w-4" />
                Disconnect
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="h-4 w-4 text-sky-400" />
              Gmail Inbox
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-xs text-slate-500">
              Poll unread emails and create leads automatically.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={pollGmail}
              disabled={!status?.connected || actionLoading === "gmail"}
            >
              <RefreshCw className="h-3 w-3" />
              Poll Inbox
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4 text-sky-400" />
              Calendar Sync
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-xs text-slate-500">
              Push unsynced jobs to Google Calendar.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={syncCalendar}
              disabled={!status?.connected || actionLoading === "calendar"}
            >
              <RefreshCw className="h-3 w-3" />
              Sync Jobs
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <RefreshCw className="h-4 w-4 text-sky-400" />
              Run Automations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-xs text-slate-500">
              Process due follow-ups and overdue leads now.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={runAutomations}
              disabled={actionLoading === "automations"}
            >
              Run Now
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
