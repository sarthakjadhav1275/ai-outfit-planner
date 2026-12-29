"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Input, Label } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError(
        res.error === "DATABASE_UNAVAILABLE"
          ? "Database unreachable. Start Docker Postgres on port 5436."
          : "Invalid email or password"
      );
      return;
    }
    router.push("/planner");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-sm p-7">
      <h1 className="font-display text-3xl font-medium">Sign in</h1>
      <p className="mt-1 text-sm text-secondary-foreground">
        Open your digital closet and daily forecast
      </p>

      {error ? (
        <div className="mt-4 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nina@fold.local"
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {loading ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle p-3.5 text-xs">
        <div>
          <p className="font-medium text-foreground">Demo wardrobe</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
            nina@fold.local / FoldPass123!
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setEmail("nina@fold.local");
            setPassword("FoldPass123!");
          }}
        >
          Fill
        </Button>
      </div>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        No account yet?{" "}
        <Link href="/register" className="font-medium text-foreground underline">
          Create account
        </Link>
      </p>
    </Card>
  );
}
