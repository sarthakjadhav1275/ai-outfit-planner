"use client";

import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, Input, Label, RuleTag } from "@/components/ui/primitives";

interface SettingsData {
  user: { name: string; email: string; aiDataConsent: boolean };
  counts: { closetItems: number; outfitsLogged: number; cachedWeatherHours: number };
  integrations: { openaiConfigured: boolean; weatherProvider: string };
  quota: { dailyLiveUsed: number; dailyLimit: number; totalCostUsd: number };
}

export function SettingsClient() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/settings/privacy", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleConsent() {
    if (!data) return;
    setSaving(true);
    const next = !data.user.aiDataConsent;
    const res = await fetch("/api/settings/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiDataConsent: next }),
    });
    setSaving(false);
    if (res.ok) {
      setData({ ...data, user: { ...data.user, aiDataConsent: next } });
      toast.success(next ? "AI Vision enabled (store: false)" : "AI Vision disabled");
    }
  }

  async function deleteAccount() {
    const res = await fetch("/api/settings/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm }),
    });
    if (res.ok) {
      toast.success("Account deleted");
      await signOut({ callbackUrl: "/" });
    }
  }

  if (!data) {
    return <Card className="p-8 text-sm text-muted-foreground">Loading settings</Card>;
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-display text-4xl font-medium tracking-[-0.02em] md:text-5xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-secondary-foreground">
          Photo privacy, opt-in Vision consent, weather cache, and account deletion
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-medium">{data.user.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{data.user.email}</p>
          </div>
          <RuleTag tone="rain">Open-Meteo hourly cache</RuleTag>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-border bg-surface-subtle p-4">
            <p className="text-xs text-muted-foreground">Closet pieces</p>
            <p className="mt-1 font-sans text-3xl font-semibold tabular-nums">
              {data.counts.closetItems}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-4">
            <p className="text-xs text-muted-foreground">Outfits logged</p>
            <p className="mt-1 font-sans text-3xl font-semibold tabular-nums">
              {data.counts.outfitsLogged}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-4">
            <p className="text-xs text-muted-foreground">Weather cache rows</p>
            <p className="mt-1 font-sans text-3xl font-semibold tabular-nums">
              {data.counts.cachedWeatherHours}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-2xl font-medium">OpenAI Vision consent</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Garment photos are sent once with <code className="font-mono">store: false</code> when opted in. Saved text tags are never re-sent.
          </p>

          <div className="mt-5 flex items-center justify-between rounded-lg border border-border bg-surface-subtle p-4">
            <div>
              <p className="text-sm font-medium">Auto-tag with Vision</p>
              <p className="text-xs text-muted-foreground">Off by default — runs local keyword rules</p>
            </div>
            <Button
              size="sm"
              variant={data.user.aiDataConsent ? "primary" : "outline"}
              disabled={saving}
              onClick={() => void toggleConsent()}
            >
              {data.user.aiDataConsent ? "Enabled" : "Disabled"}
            </Button>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">OPENAI_API_KEY configured</span>
            <RuleTag tone={data.integrations.openaiConfigured ? "sage" : "neutral"}>
              {String(data.integrations.openaiConfigured)}
            </RuleTag>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-2xl font-medium">Daily Vision quota</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Local fallback tagging does not consume quota
          </p>
          <div className="mt-5 space-y-3 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Live Vision calls today</span>
              <span className="font-mono text-foreground">
                {data.quota.dailyLiveUsed} / {data.quota.dailyLimit}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full bg-warmth-bright"
                style={{
                  width: `${Math.min(
                    100,
                    (data.quota.dailyLiveUsed / Math.max(1, data.quota.dailyLimit)) * 100
                  )}%`,
                }}
              />
            </div>
            <div className="flex justify-between pt-2">
              <span className="text-muted-foreground">Estimated cumulative spend</span>
              <span className="font-mono text-foreground">
                ${data.quota.totalCostUsd.toFixed(6)}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium">
          <ShieldCheck className="h-5 w-5 text-sage" strokeWidth={1.5} />
          Photo privacy &amp; attribution
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-secondary-foreground">
          <li>Closet photos can reveal your home or face. Crop backgrounds and resize before uploading (client-side resizing to 960px is automatic).</li>
          <li>Uploaded images live outside public web assets in <code className="font-mono">.private-uploads/closet/</code> and require session authentication.</li>
          <li>Weather data comes from Open-Meteo (free for non-commercial use up to 10,000 calls/day with CC BY 4.0 attribution), cached per city and UTC hour.</li>
        </ul>
      </Card>

      <Card className="border-danger-border p-6">
        <h2 className="font-display text-2xl font-medium text-danger">Delete account</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Permanently remove your closet items, uploaded photos, and outfit logs.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="w-56">
            <Label htmlFor="del">Type DELETE to confirm</Label>
            <Input
              id="del"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <Button
            variant="danger"
            disabled={confirm !== "DELETE"}
            onClick={() => void deleteAccount()}
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            Delete account
          </Button>
        </div>
      </Card>
    </div>
  );
}
