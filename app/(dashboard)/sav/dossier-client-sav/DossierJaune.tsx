import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function DossierJaune({
  numero,
  children,
  className,
}: {
  numero: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative pt-8", className)}>
      <div className="absolute left-5 top-0 flex h-9 items-center gap-2 rounded-t-xl bg-[#e8b423] px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-950/70">
          N°
        </span>
        <span className="font-mono text-sm font-bold tracking-[0.22em] text-amber-950">
          {numero}
        </span>
      </div>
      <div className="relative overflow-hidden rounded-2xl rounded-tl-md bg-gradient-to-br from-[#ffe9a3] via-[#f6c445] to-[#e2aa18] p-4 shadow-[0_18px_34px_-20px_rgba(120,78,0,0.9)] ring-1 ring-amber-800/20">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/40 to-transparent" />
        <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/30 blur-2xl" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
