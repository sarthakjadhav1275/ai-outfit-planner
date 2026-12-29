import Link from "next/link";
import { ArrowRight, CloudRain, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { FoldMark } from "@/components/layout/app-shell";

const HERO_GARMENTS = [
  { name: "Blazer", kind: "Outerwear", img: "/garments/blazer.jpg", meta: "f4 · w2" },
  { name: "Shirt", kind: "Top", img: "/garments/shirt.jpg", meta: "f3 · w1" },
  { name: "Chinos", kind: "Bottom", img: "/garments/chinos.jpg", meta: "f3 · w2" },
  { name: "Boots", kind: "Shoes · WP", img: "/garments/boots.jpg", meta: "f2 · rain" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <FoldMark />
          <span className="font-display text-2xl font-semibold tracking-[-0.02em]">
            Fold
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-5">
          <Link
            href="/login"
            className="text-sm font-medium text-secondary-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Create account
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 pb-20 pt-8 md:pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="font-display text-[3.2rem] font-medium leading-[0.98] tracking-[-0.025em] text-foreground [text-wrap:balance] md:text-[4.25rem]">
              Dress for the forecast from your own closet
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-secondary-foreground">
              Photograph each piece once, edit its warmth and formality tags, and let Fold pair outfits that match live Open-Meteo weather, respect the rain rule, and never repeat yesterday.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover active:scale-[0.98]"
              >
                Open demo closet
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center rounded-full border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
              >
                Create account
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-2 font-mono text-[11px]">
              <span className="rounded-full border border-warmth-border bg-warmth-soft px-3 py-1 text-warmth">
                15°C · warmth 5
              </span>
              <span className="rounded-full border border-rain-border bg-rain-soft px-3 py-1 text-rain">
                Rain rule active
              </span>
              <span className="rounded-full border border-sage-border bg-sage-soft px-3 py-1 text-sage">
                No repeats
              </span>
            </div>
          </div>

          {/* Indyx-style 2x2 studio flat-lay outfit canvas */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-7">
            {HERO_GARMENTS.map((item) => (
              <div
                key={item.name}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="aspect-[4/4] w-full overflow-hidden bg-pedestal">
                  <img
                    src={item.img}
                    alt={`${item.name} studio flat-lay`}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.kind}</p>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {item.meta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <section className="mt-20 grid gap-10 border-t border-border pt-12 md:grid-cols-3">
          <div>
            <CloudRain className="h-5 w-5 text-rain" strokeWidth={1.5} />
            <h2 className="mt-4 font-display text-2xl font-medium">Visible outfit rules</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Every recommendation shows its warmth target, formality spread (no loafers with shorts), waterproof rain check, and excluded repeats from yesterday.
            </p>
          </div>
          <div>
            <SlidersHorizontal className="h-5 w-5 text-warmth" strokeWidth={1.5} />
            <h2 className="mt-4 font-display text-2xl font-medium">Warmer or sharper in one click</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Steer any look with Warmer, Cooler, More professional, and More casual controls powered by exact Lab 5 rules instead of random guessing.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-5 w-5 text-sage" strokeWidth={1.5} />
            <h2 className="mt-4 font-display text-2xl font-medium">Tag once, keep photos private</h2>
            <p className="mt-2 text-sm leading-relaxed text-secondary-foreground">
              Images are resized before upload and saved outside public assets. OpenAI Vision is opt-in with <code className="font-mono text-xs">store: false</code>; saved tags avoid resending photos.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 text-xs text-muted-foreground">
          <span>Fold — Editorial AI Outfit Planner</span>
          <span className="font-mono">Open-Meteo weather (CC BY 4.0) · Synthetic studio wardrobe</span>
        </div>
      </footer>
    </div>
  );
}
