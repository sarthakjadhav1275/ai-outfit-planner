"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CloudRain,
  Droplets,
  Flame,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, Input, Label, RuleTag } from "@/components/ui/primitives";

interface WeatherData {
  location: string;
  tempC: number;
  isRaining: boolean;
  conditionLabel: string;
  source: string;
  cached: boolean;
  attribution: string;
}

interface OutfitPiece {
  id: string;
  name: string;
  kind: "top" | "bottom" | "outer" | "shoes";
  warmth: number;
  formality: number;
  waterproof: boolean;
  color?: string;
  material?: string;
  imagePath?: string | null;
}

interface OutfitPayload {
  outfit: {
    items: OutfitPiece[];
    itemNames: string[];
    warmth: number;
    requiredWarmth: number;
    baseWarmth: number;
    warmerShift: number;
    formality: number;
    targetFormality: number;
    formalitySpread: number;
    raining: boolean;
    hasWaterproofProtection: boolean;
    explanation: string;
  } | null;
  reasonIfNone: string | null;
  requiredWarmth: number;
  targetFormality: number;
  excludedWornNames: string[];
  closetSize: number;
}

const WEATHER_PRESETS = [
  { label: "Warm 26°C", tempC: 26, raining: false },
  { label: "Mild 20°C", tempC: 20, raining: false },
  { label: "Rainy 15°C", tempC: 15, raining: true },
  { label: "Cold 6°C", tempC: 6, raining: false },
];

export function PlannerClient() {
  const [city, setCity] = useState("London");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [tempC, setTempC] = useState(15);
  const [raining, setRaining] = useState(true);
  const [occasion, setOccasion] = useState<"casual" | "work" | "formal">("casual");
  const [warmerShift, setWarmerShift] = useState(0);
  const [formalityShift, setFormalityShift] = useState(0);
  const [avoidRepeats, setAvoidRepeats] = useState(true);
  const [result, setResult] = useState<OutfitPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [logging, setLogging] = useState(false);

  const recommend = useCallback(
    async (opts?: {
      t?: number;
      r?: boolean;
      o?: "casual" | "work" | "formal";
      ws?: number;
      fs?: number;
      ar?: boolean;
      loc?: string;
    }) => {
      setLoading(true);
      try {
        const res = await fetch("/api/outfits/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location: opts?.loc ?? city,
            tempC: opts?.t ?? tempC,
            raining: opts?.r ?? raining,
            occasion: opts?.o ?? occasion,
            warmerShift: opts?.ws ?? warmerShift,
            formalityShift: opts?.fs ?? formalityShift,
            avoidRepeats: opts?.ar ?? avoidRepeats,
          }),
        });
        const data = (await res.json()) as OutfitPayload;
        if (!res.ok) throw new Error("Unable to plan outfit");
        setResult(data);
      } catch {
        toast.error("Could not generate outfit recommendation");
      } finally {
        setLoading(false);
      }
    },
    [avoidRepeats, city, formalityShift, occasion, raining, tempC, warmerShift]
  );

  async function lookupCityWeather(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const wx = (await res.json()) as WeatherData;
      setWeather(wx);
      setTempC(wx.tempC);
      setRaining(wx.isRaining);
      setWarmerShift(0);
      setFormalityShift(0);
      toast.success(
        `${wx.location}: ${wx.tempC}°C (${wx.cached ? "hourly cache" : wx.source})`
      );
      void recommend({ t: wx.tempC, r: wx.isRaining, ws: 0, fs: 0, loc: wx.location });
    }
  }

  useEffect(() => {
    void recommend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function logToday() {
    if (!result?.outfit) return;
    setLogging(true);
    const o = result.outfit;
    const res = await fetch("/api/outfits/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: weather?.location ?? city,
        tempC,
        raining,
        occasion,
        itemIds: o.items.map((i) => i.id),
        itemNames: o.itemNames,
        requiredWarmth: o.requiredWarmth,
        achievedWarmth: o.warmth,
        targetFormality: o.targetFormality,
        achievedFormality: o.formality,
        warmerShift,
        formalityShift,
        explanation: o.explanation,
      }),
    });
    setLogging(false);
    if (res.ok) {
      toast.success("Logged to outfit history — pieces blocked from tomorrow's pick");
      void recommend();
    } else {
      toast.error("Unable to log outfit");
    }
  }

  function applyPreset(p: { label: string; tempC: number; raining: boolean }) {
    setTempC(p.tempC);
    setRaining(p.raining);
    setWarmerShift(0);
    setFormalityShift(0);
    void recommend({ t: p.tempC, r: p.raining, ws: 0, fs: 0 });
  }

  function resetShifts() {
    setWarmerShift(0);
    setFormalityShift(0);
    void recommend({ ws: 0, fs: 0 });
  }

  return (
    <div className="space-y-8">
      {/* Editorial header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] md:text-5xl">
            Today&apos;s outfit
          </h1>
          <p className="mt-1.5 text-sm text-secondary-foreground">
            Deterministic pairing for warmth, rain protection, formality balance, and zero repeats
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {WEATHER_PRESETS.map((p) => {
            const active = Math.round(tempC) === p.tempC && raining === p.raining;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className={`rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-secondary-foreground hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Bar */}
      <Card className="p-5">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
          <form onSubmit={lookupCityWeather} className="flex gap-2 lg:col-span-4">
            <div className="flex-1">
              <Label htmlFor="city">City (Open-Meteo hourly cache)</Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="pl-9"
                  placeholder="London, Tokyo, New York"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" className="self-end">
              Fetch
            </Button>
          </form>

          <div className="lg:col-span-2">
            <Label htmlFor="temp-input">Temp (°C)</Label>
            <Input
              id="temp-input"
              type="number"
              value={tempC}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTempC(v);
                void recommend({ t: v });
              }}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="flex items-end gap-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => {
                const next = !raining;
                setRaining(next);
                void recommend({ r: next });
              }}
              className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                raining
                  ? "border-rain-border bg-rain-soft text-rain"
                  : "border-border bg-surface text-secondary-foreground"
              }`}
            >
              {raining ? <CloudRain className="h-4 w-4" strokeWidth={1.6} /> : <Sun className="h-4 w-4" strokeWidth={1.6} />}
              {raining ? "Rain rule on" : "Dry"}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !avoidRepeats;
                setAvoidRepeats(next);
                void recommend({ ar: next });
              }}
              className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                avoidRepeats
                  ? "border-sage-border bg-sage-soft text-sage"
                  : "border-border bg-surface text-secondary-foreground"
              }`}
            >
              <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
              No repeats
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-subtle p-1 lg:col-span-3">
            {(["casual", "work", "formal"] as const).map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => {
                  setOccasion(occ);
                  setFormalityShift(0);
                  void recommend({ o: occ, fs: 0 });
                }}
                className={`h-8 flex-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  occasion === occ
                    ? "bg-primary text-primary-foreground"
                    : "text-secondary-foreground hover:text-foreground"
                }`}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Main Split: Editorial Garment Canvas + Visible Rules Panel */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {result?.outfit ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {result.outfit.items.map((item) => (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl border border-border bg-surface"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden bg-pedestal">
                      {item.imagePath ? (
                        <img
                          src={item.imagePath}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                          No photo
                        </div>
                      )}
                    </div>
                    <div className="p-3.5">
                      <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {item.kind}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-foreground">
                        {item.name}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[10px]">
                        <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-secondary-foreground">
                          w{item.warmth}
                        </span>
                        <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-secondary-foreground">
                          f{item.formality}
                        </span>
                        {item.waterproof ? (
                          <span className="rounded bg-rain-soft px-1.5 py-0.5 text-rain">
                            WP
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Steering Buttons (Lab 5 exact controls) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="warmth"
                    size="sm"
                    disabled={loading}
                    onClick={() => {
                      const next = Math.min(6, warmerShift + 2);
                      setWarmerShift(next);
                      void recommend({ ws: next });
                    }}
                  >
                    <Flame className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Warmer (+2)
                  </Button>
                  <Button
                    variant="rain"
                    size="sm"
                    disabled={loading}
                    onClick={() => {
                      const next = Math.max(-6, warmerShift - 2);
                      setWarmerShift(next);
                      void recommend({ ws: next });
                    }}
                  >
                    <Snowflake className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Cooler (-2)
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loading}
                    onClick={() => {
                      const next = Math.min(3, formalityShift + 1.5);
                      setFormalityShift(next);
                      void recommend({ fs: next });
                    }}
                  >
                    More professional
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loading}
                    onClick={() => {
                      const next = Math.max(-3, formalityShift - 1.5);
                      setFormalityShift(next);
                      void recommend({ fs: next });
                    }}
                  >
                    More casual
                  </Button>
                  {(warmerShift !== 0 || formalityShift !== 0) ? (
                    <Button variant="ghost" size="sm" onClick={resetShifts}>
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Reset
                    </Button>
                  ) : null}
                </div>

                <Button disabled={logging} onClick={() => void logToday()}>
                  <Check className="h-4 w-4" strokeWidth={1.6} />
                  {logging ? "Logging" : "Wear this outfit"}
                </Button>
              </div>
            </>
          ) : (
            <Card className="p-10 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-warmth" strokeWidth={1.5} />
              <h2 className="mt-3 font-display text-2xl font-medium">
                No valid outfit fits these rules
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-secondary-foreground">
                {result?.reasonIfNone ??
                  "Add a waterproof item or relax the no-repeat filter instead of guessing."}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {avoidRepeats ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAvoidRepeats(false);
                      void recommend({ ar: false });
                    }}
                  >
                    Include yesterday&apos;s pieces
                  </Button>
                ) : null}
                {raining ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRaining(false);
                      void recommend({ r: false });
                    }}
                  >
                    Switch to dry weather
                  </Button>
                ) : null}
              </div>
            </Card>
          )}
        </div>

        {/* Visible Rules Ledger Panel */}
        <Card className="h-fit p-6 lg:col-span-4">
          <h2 className="font-display text-2xl font-medium">How this outfit was chosen</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Every constraint is evaluated deterministically before display
          </p>

          <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-secondary-foreground">Warmth target</span>
              <RuleTag tone="warmth">
                {result?.outfit ? `${result.outfit.warmth} / ${result.requiredWarmth}` : `${result?.requiredWarmth ?? "—"}`}
              </RuleTag>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-foreground">Formality target</span>
              <RuleTag>
                {result?.outfit
                  ? `${result.outfit.formality.toFixed(2)} (goal ${result.targetFormality.toFixed(1)})`
                  : `${result?.targetFormality?.toFixed(1) ?? "—"}`}
              </RuleTag>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-foreground">Clash guard (max − min)</span>
              <RuleTag tone="sage">
                {result?.outfit ? `spread ${result.outfit.formalitySpread} ≤ 2` : "≤ 2"}
              </RuleTag>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-foreground">Rain rule</span>
              <RuleTag tone={raining ? "rain" : "neutral"}>
                <Droplets className="h-3 w-3" strokeWidth={1.6} />
                {raining
                  ? result?.outfit?.hasWaterproofProtection
                    ? "Waterproof met"
                    : "Blocked"
                  : "Optional"}
              </RuleTag>
            </div>
          </div>

          {result?.excludedWornNames?.length ? (
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs font-medium text-secondary-foreground">
                Excluded (worn recently)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.excludedWornNames.map((n) => (
                  <span
                    key={n}
                    className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-muted-foreground line-through"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {weather ? (
            <p className="mt-5 border-t border-border pt-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {weather.location} · {weather.conditionLabel} ({weather.cached ? "cached" : "live"}).{" "}
              {weather.attribution}
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
