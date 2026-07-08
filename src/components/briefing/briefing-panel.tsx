"use client";

import { useState, useEffect } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface Briefing {
  id: string;
  briefing_date: string;
  content: string;
  created_at: string;
}

export function BriefingPanel() {
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  async function loadBriefings() {
    const res = await fetch("/api/briefing");
    const data = await res.json();
    setBriefings(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => {
    loadBriefings();
  }, []);

  async function generateNow() {
    setGenerating(true);
    try {
      await fetch("/api/briefing", { method: "POST" });
      await loadBriefings();
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">Loading briefings...</p>;

  const today = briefings[0];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={generateNow} disabled={generating} variant="secondary">
          <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
          {generating ? "Generating..." : "Generate Today's Briefing"}
        </Button>
      </div>

      {today ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              Briefing — {formatDate(today.briefing_date)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-invert prose-sm max-w-none">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-300">
                {today.content}
              </pre>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-slate-600" />
            <p className="mt-4 text-sm text-slate-400">
              No briefing generated yet today. Click the button above to generate one.
            </p>
          </CardContent>
        </Card>
      )}

      {briefings.length > 1 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-400">Previous Briefings</p>
          {briefings.slice(1).map((b) => (
            <Card key={b.id}>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500 mb-2">{formatDate(b.briefing_date)}</p>
                <p className="text-sm text-slate-400 line-clamp-3">{b.content.slice(0, 200)}...</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
