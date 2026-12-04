import Image from "next/image";
import type { ReactNode } from "react";

export function Letterhead() {
  return (
    <div className="letterhead flex flex-col items-center gap-3 border-b-2 border-slate-950 px-4 py-4 text-center sm:flex-row sm:justify-center sm:gap-5 sm:py-5 sm:text-left">
      <Image src="/logo.png" alt="Kpandji" width={180} height={90} className="h-14 w-auto sm:h-16" />
      <div>
        <p className="text-base font-bold tracking-[0.04em] text-slate-950 sm:text-xl">KPANDJI AUTOMOBILES</p>
        <p className="text-xs font-medium text-slate-600 sm:text-sm">Constructeur et Assembleur Automobile</p>
      </div>
    </div>
  );
}

export function Letterfoot() {
  return (
    <footer className="letterfoot mt-auto border-t border-slate-300 px-3 py-3 text-center text-[10px] leading-relaxed text-slate-600 sm:px-6 sm:text-[11px]">
      <p>Abidjan, Cocody – Riviéra Palmerais – 06 BP 1255 Abidjan 06 / Tel : 00225 01 01 04 77 03</p>
      <p>Email: info@kpandji.com RCCM : CI-ABJ-03-2022-B13-00710 / CC :2213233 – ECOBANK : CI059 01046 121659429001 46</p>
      <p>kpandjiautomobiles@gmail.com / www.kpandji.com</p>
    </footer>
  );
}

export function KpandjiSheet({
  page,
  label,
  last = false,
  children,
}: {
  page: 1 | 2 | 3 | 4;
  label: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <article className={`a4-sheet mx-auto flex w-full max-w-[210mm] flex-col bg-white shadow-[0_18px_50px_-28px_rgba(15,23,42,0.55)] ring-1 ring-slate-200 md:min-h-[297mm] ${last ? "a4-last" : ""}`}>
      <Letterhead />
      <p className="px-4 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:px-6">
        Page {page} / 4 · {label}
      </p>
      <div className="sheet-body flex-1 px-3 py-3 sm:px-6">{children}</div>
      <Letterfoot />
    </article>
  );
}
