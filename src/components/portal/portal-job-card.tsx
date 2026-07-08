"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Clock, Phone, CheckCircle, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";
import { formatDateTime, formatTime, statusColor } from "@/lib/utils";
import { PhotoUpload } from "@/components/portal/photo-upload";
import type { Job } from "@/types/database";

const STATUS_ACTIONS = [
  { status: "confirmed", label: "Confirm", icon: CheckCircle },
  { status: "in_progress", label: "Start Job", icon: Play },
  { status: "completed", label: "Complete", icon: CheckCircle },
  { status: "no_show", label: "No Show", icon: XCircle },
] as const;

export function PortalJobCard({ job }: { job: Job }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function updateStatus(status: string) {
    setLoading(status);
    try {
      const res = await fetch(`/api/portal/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Update failed");
      router.refresh();
    } catch {
      alert("Failed to update job status");
    } finally {
      setLoading(null);
    }
  }

  const customer = job.customer as { full_name?: string; phone?: string } | undefined;
  const availableActions = STATUS_ACTIONS.filter((a) => {
    if (job.status === "scheduled") return ["confirmed", "in_progress"].includes(a.status);
    if (job.status === "confirmed") return ["in_progress", "no_show"].includes(a.status);
    if (job.status === "in_progress") return ["completed", "no_show"].includes(a.status);
    return false;
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base">{job.title}</CardTitle>
            <p className="text-xs text-slate-500">{job.job_number}</p>
          </div>
          <Badge className={statusColor(job.status)}>
            {job.status.replace(/_/g, " ")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Clock className="h-4 w-4" />
          {formatDateTime(job.scheduled_start)} – {formatTime(job.scheduled_end)}
        </div>

        {job.postcode && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <MapPin className="h-4 w-4" />
            {[job.address_line1, job.postcode].filter(Boolean).join(", ")}
          </div>
        )}

        {customer?.full_name && (
          <p className="text-sm text-slate-300">{customer.full_name}</p>
        )}

        {customer?.phone && (
          <a
            href={`tel:${customer.phone}`}
            className="flex items-center gap-2 text-sm text-sky-400 hover:underline"
          >
            <Phone className="h-4 w-4" />
            {customer.phone}
          </a>
        )}

        {job.revenue > 0 && (
          <p className="text-sm text-emerald-400">
            Payout: £{(job.subcontractor_payout || job.revenue * 0.6).toFixed(2)}
          </p>
        )}

        {availableActions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {availableActions.map(({ status, label, icon: Icon }) => (
              <Button
                key={status}
                size="sm"
                variant={status === "completed" ? "default" : "secondary"}
                onClick={() => updateStatus(status)}
                disabled={loading !== null}
              >
                <Icon className="h-3 w-3" />
                {loading === status ? "Updating..." : label}
              </Button>
            ))}
          </div>
        )}

        <PhotoUpload jobId={job.id} />
      </CardContent>
    </Card>
  );
}
