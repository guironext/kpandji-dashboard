"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileWarning } from "lucide-react";
import ProgressionJob from "./ProgressionJob";
import { normalizeEtapeJob, type EtapeJobSav } from "@/lib/sav/etapeJobSav";

type Motorisation = "ELECTRIQUE" | "ESSENCE" | "DIESEL" | "HYBRIDE";
type Transmission = "AUTOMATIQUE" | "MANUEL";

interface VoitureDossier {
  id: string;
  model: string;
  motorisation: Motorisation;
  transmission: Transmission;
  couleur: string;
  nbr_portes: string;
  immatriculation: string | null;
  chassisNumber: string | null;
  etapeJob?: string | null;
  orValideeAt?: string | null;
}

interface Dossier {
  id: string;
  numeroDossier: string;
  nom: string;
  prenom: string;
  email?: string | null;
  contact: string;
  entreprise?: string | null;
  localisation?: string | null;
  secteur_activite?: string | null;
  createdAt: string;
  VoitureSAV: VoitureDossier[];
}

export default function DossierDetailClient({ id }: { id: string }) {
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/sav/dossier-client-sav/${id}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.success) {
          setError(json.error || "Dossier introuvable");
          setDossier(null);
          return;
        }
        setDossier(json.data);
      } catch {
        if (!cancelled) setError("Impossible de charger ce dossier");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="min-h-full bg-[#eef3f1] pb-12 sm:pb-16">
      <div className="mx-auto max-w-5xl px-2.5 pt-3 sm:px-6 sm:pt-6">
        {/* Back link */}
        <Link
          href="/sav/dossier-client-sav"
          className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:text-slate-900 sm:mb-4 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Tous les dossiers
        </Link>

        {loading ? (
          /* Skeleton loading */
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 sm:rounded-[28px]">
              <div className="px-4 pt-5 pb-2 sm:px-6">
                <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-6 w-48 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-50" />
                <div className="mt-4 h-2 w-full animate-pulse rounded-full bg-slate-100" />
              </div>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex-1 animate-pulse rounded-2xl bg-slate-50"
                      style={{ height: "60px" }}
                    />
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-50 px-4 py-5 sm:px-6">
                <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-5 w-40 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-full max-w-sm animate-pulse rounded bg-slate-50" />
              </div>
            </div>
          </div>
        ) : error || !dossier ? (
          /* Error state */
          <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200 sm:rounded-[28px]">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 ring-1 ring-amber-100">
              <FileWarning className="h-7 w-7 text-amber-500" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-slate-900">Dossier introuvable</h1>
            <p className="mt-2 max-w-xs text-sm text-slate-500">{error}</p>
            <Link
              href="/sav/dossier-client-sav"
              className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Retour à la liste
            </Link>
          </div>
        ) : (
          <>
            <ProgressionJob
              context={`${dossier.prenom} ${dossier.nom}`}
              client={{
                id: dossier.id,
                nom: dossier.nom,
                prenom: dossier.prenom,
                email: dossier.email,
                contact: dossier.contact,
                entreprise: dossier.entreprise,
                localisation: dossier.localisation,
              }}
              voitures={dossier.VoitureSAV.map((voiture) => ({
                id: voiture.id,
                model: voiture.model,
                immatriculation: voiture.immatriculation,
                chassisNumber: voiture.chassisNumber,
                couleur: voiture.couleur,
                etapeJob: normalizeEtapeJob(voiture.etapeJob),
                orValideeAt: voiture.orValideeAt,
              }))}
              onEtapeChange={(voitureId, etapeJob: EtapeJobSav) => {
                setDossier((prev) =>
                  prev
                    ? {
                        ...prev,
                        VoitureSAV: prev.VoitureSAV.map((voiture) =>
                          voiture.id === voitureId ? { ...voiture, etapeJob } : voiture,
                        ),
                      }
                    : prev,
                );
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
