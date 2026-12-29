"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, Input, Label, RuleTag } from "@/components/ui/primitives";

type Kind = "top" | "bottom" | "outer" | "shoes";

interface ClosetItem {
  id: string;
  name: string;
  kind: Kind;
  warmth: number;
  formality: number;
  waterproof: boolean;
  color: string;
  material: string;
  tagSource: string;
  displayImageUrl: string | null;
}

const KIND_TABS: Array<{ key: "all" | Kind; label: string }> = [
  { key: "all", label: "All" },
  { key: "top", label: "Tops" },
  { key: "bottom", label: "Bottoms" },
  { key: "outer", label: "Outerwear" },
  { key: "shoes", label: "Shoes" },
];

/** Resizes uploaded garment photos client-side before sending to save privacy & bandwidth */
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ClosetClient() {
  const [items, setItems] = useState<ClosetItem[]>([]);
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const [openAdd, setOpenAdd] = useState(false);

  const [name, setName] = useState("");
  const [kind, setKind] = useState<Kind>("outer");
  const [warmth, setWarmth] = useState(2);
  const [formality, setFormality] = useState(3);
  const [waterproof, setWaterproof] = useState(false);
  const [color, setColor] = useState("Neutral");
  const [material, setMaterial] = useState("Cotton");
  const [tagSource, setTagSource] = useState<"manual" | "vision" | "rule-fallback">("manual");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [tagging, setTagging] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/closet", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageToDataUrl(file);
      setPhotoPreview(resized);
      toast.success("Photo resized client-side for privacy");
    } catch {
      toast.error("Please select a valid JPEG, PNG, or WebP photo");
    }
  }

  async function autoTag() {
    setTagging(true);
    const res = await fetch("/api/closet/tag", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hintName: name, imageDataUrl: photoPreview }),
    });
    setTagging(false);
    if (res.ok) {
      const { tags } = await res.json();
      setName(tags.name);
      setKind(tags.kind);
      setWarmth(tags.warmth);
      setFormality(tags.formality);
      setWaterproof(tags.waterproof);
      setColor(tags.color);
      setMaterial(tags.material);
      setTagSource(tags.mode);
      toast.success(`Tagged via ${tags.mode} — review and edit before saving`);
    }
  }

  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/closet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        kind,
        warmth,
        formality,
        waterproof,
        color,
        material,
        tagSource,
        imageDataUrl: photoPreview,
      }),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Saved garment tags to closet");
      setOpenAdd(false);
      setName("");
      setPhotoPreview(null);
      await load();
    } else {
      const b = await res.json().catch(() => ({}));
      toast.error(b.error || "Unable to save garment");
    }
  }

  async function toggleWaterproof(item: ClosetItem) {
    const res = await fetch(`/api/closet/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ waterproof: !item.waterproof }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, waterproof: !x.waterproof } : x))
      );
      toast.success("Updated waterproof tag");
    }
  }

  async function removeItem(id: string) {
    const res = await fetch(`/api/closet/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Garment removed");
    }
  }

  const visible =
    filter === "all" ? items : items.filter((i) => i.kind === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] md:text-5xl">
            Closet
          </h1>
          <p className="mt-1.5 text-sm text-secondary-foreground">
            {items.length} cataloged pieces · tag photos once and edit any attribute anytime
          </p>
        </div>

        <Button onClick={() => setOpenAdd((v) => !v)}>
          {openAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {openAdd ? "Close" : "Add piece"}
        </Button>
      </div>

      {openAdd ? (
        <Card className="p-6">
          <form onSubmit={saveItem} className="grid gap-6 md:grid-cols-12">
            <div className="space-y-3 md:col-span-4">
              <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-pedestal">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Garment preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <p className="px-6 text-center text-xs text-muted-foreground">
                    Optional garment photo (resized to 960px locally before upload)
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Select photo
                </Button>
                <Button
                  type="button"
                  variant="warmth"
                  size="sm"
                  disabled={tagging}
                  onClick={() => void autoTag()}
                >
                  {tagging ? "Tagging" : "Auto-tag"}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPickPhoto}
                  className="sr-only"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 md:col-span-8">
              <div className="sm:col-span-2">
                <Label htmlFor="g-name">Garment name</Label>
                <Input
                  id="g-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Navy Trench Coat"
                />
              </div>
              <div>
                <Label htmlFor="g-kind">Category</Label>
                <select
                  id="g-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as Kind)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="outer">Outerwear</option>
                  <option value="shoes">Shoes</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="g-warmth">Warmth (0–4)</Label>
                  <Input
                    id="g-warmth"
                    type="number"
                    min={0}
                    max={4}
                    value={warmth}
                    onChange={(e) => setWarmth(Number(e.target.value))}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label htmlFor="g-form">Formality (1–5)</Label>
                  <Input
                    id="g-form"
                    type="number"
                    min={1}
                    max={5}
                    value={formality}
                    onChange={(e) => setFormality(Number(e.target.value))}
                    className="font-mono"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="g-color">Color</Label>
                <Input id="g-color" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="g-mat">Material</Label>
                <Input id="g-mat" value={material} onChange={(e) => setMaterial(e.target.value)} />
              </div>
              <div className="flex items-center justify-between sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waterproof}
                    onChange={(e) => setWaterproof(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#264d6a]"
                  />
                  Waterproof (counts for the rain rule)
                </label>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving" : "Save piece"}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {KIND_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filter === t.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-secondary-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((item) => (
          <div
            key={item.id}
            className="group overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div className="aspect-[3/4] w-full overflow-hidden bg-pedestal">
              {item.displayImageUrl ? (
                <img
                  src={item.displayImageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No image
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.color} · {item.material}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${item.name}`}
                  className="h-7 w-7"
                  onClick={() => void removeItem(item.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <RuleTag tone="warmth">w{item.warmth}</RuleTag>
                <RuleTag>f{item.formality}</RuleTag>
                <button
                  type="button"
                  onClick={() => void toggleWaterproof(item)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium cursor-pointer ${
                    item.waterproof
                      ? "border-rain-border bg-rain-soft text-rain"
                      : "border-border bg-surface-subtle text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.waterproof ? "Waterproof" : "Dry only"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
