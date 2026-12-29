import Link from "next/link";
import { FoldMark } from "@/components/layout/app-shell";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <FoldMark />
        <span className="font-display text-3xl font-semibold tracking-[-0.02em]">
          Fold
        </span>
      </Link>
      {children}
      <p className="mt-8 max-w-sm text-center text-xs text-muted-foreground">
        Closet photos stay private. OpenAI Vision is off by default until you opt in on Settings.
      </p>
    </div>
  );
}
