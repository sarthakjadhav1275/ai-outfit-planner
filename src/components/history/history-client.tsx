"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudRain, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, RuleTag } from "@/components/ui/primitives";
import { formatShortDate } from "@/lib/utils";

interface HistoryEntry {
  id: string;
  wornDate: string;
  location: string;
  tempC: number;
  raining: boolean;
  occasion: string;
  itemNames: string[];
  requiredWarmth: number;
  achievedWarmth: number;
  achievedFormality: number;
  explanation: string;
  resolvedItems: Array<{ name: string; kind: string; imageUrl: string | null }>;
}

export function HistoryClient() {
  const [logs, setLogs] = useState<HistoryEntry[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/outfits/history", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeLog(id: string) {
    const res = await fetch(`/api/outfits/history?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLogs((prev) => prev.filter((l) => l.id !== id));
      toast.success("History entry removed");
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-display text-4xl font-medium tracking-[-0.02em] md:text-5xl">
          Outfit history
        </h1>
        <p className="mt-1.5 text-sm text-secondary-foreground">
          Pieces worn yesterday are excluded automatically when the no-repeat rule is active
        </p>
      </div>

      {logs.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No outfits logged yet. Confirm a look on the Planner to track wear history.
        </Card>
      ) : (
        <div className="space-y-5">
          {logs.map((entry) => (
            <Card key={entry.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-2xl font-medium">
                    {formatShortDate(entry.wornDate)} · {entry.location}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <RuleTag tone="warmth">{entry.tempC}°C</RuleTag>
                    <RuleTag tone={entry.raining ? "rain" : "neutral"}>
                      {entry.raining ? (
                        <CloudRain className="h-3 w-3" strokeWidth={1.6} />
                      ) : (
                        <Sun className="h-3 w-3" strokeWidth={1.6} />
                      )}
                      {entry.raining ? "Rainy" : "Dry"}
                    </RuleTag>
                    <RuleTag className="capitalize">{entry.occasion}</RuleTag>
                    <RuleTag tone="sage">
                      w{entry.achievedWarmth}/{entry.requiredWarmth} · f{entry.achievedFormality.toFixed(1)}
                    </RuleTag>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete log from ${entry.wornDate}`}
                  onClick={() => void removeLog(entry.id)}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                </Button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {entry.resolvedItems.map((it, idx) => (
                  <div
                    key={`${entry.id}-${idx}`}
                    className="overflow-hidden rounded-lg border border-border bg-pedestal"
                  >
                    {it.imageUrl ? (
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <img
                          src={it.imageUrl}
                          alt={it.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <p className="bg-surface px-3 py-2 text-xs font-medium text-foreground">
                      {it.name}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-muted-foreground">{entry.explanation}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
