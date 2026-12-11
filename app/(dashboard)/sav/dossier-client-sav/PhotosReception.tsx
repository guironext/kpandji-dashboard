"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CameraCapture, { requestCarCamera } from "../diagnostique-arrivee/CameraCapture";
import { cn } from "@/lib/utils";

const SLOTS = [0, 1, 2, 3] as const;

export default function PhotosReception({
  photos,
  onChange,
  auteur,
  compact = false,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  auteur: string;
  compact?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const slotRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [starting, setStarting] = useState(false);
  const [uploading, setUploading] = useState(false);

  function stop(streamToStop: MediaStream | null) {
    streamToStop?.getTracks().forEach((track) => track.stop());
  }

  function replaceStream(next: MediaStream | null) {
    if (streamRef.current && streamRef.current !== next) stop(streamRef.current);
    streamRef.current = next;
    setStream(next);
  }

  useEffect(() => () => stop(streamRef.current), []);

  function close() {
    setOpen(false);
    replaceStream(null);
  }

  async function openSlot(index: number) {
    if (uploading) return;
    slotRef.current = index;
    setOpen(true);
    setStarting(true);
    try {
      replaceStream(await requestCarCamera("environment"));
    } catch {
      toast.error("Impossible d'accéder à la caméra. Utilisez l'appareil photo.");
      setOpen(false);
      fileRef.current?.click();
    } finally {
      setStarting(false);
    }
  }

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner une image");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const response = await fetch("/api/sav/fiche-reception/photo", { method: "POST", body });
      const json = await response.json();
      if (!response.ok || !json.success || typeof json.url !== "string") {
        throw new Error(json.error || "Enregistrement impossible");
      }
      const next = [0, 1, 2, 3].map((slot) => photos[slot] ?? "");
      next[slotRef.current] = json.url;
      onChange(next);
      toast.success("Photo ajoutée");
      close();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={cn("rounded-xl border border-slate-200 bg-white", compact ? "p-2" : "p-3")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">Photos du véhicule</h4>
          <p className="text-xs text-slate-400">Optionnel — jusqu&apos;à 4 photos prises par vous</p>
        </div>
        {auteur ? <p className="text-xs font-medium text-slate-500">{auteur}</p> : null}
      </div>

      <div className={cn("grid gap-2", compact ? "grid-cols-4" : "grid-cols-2 sm:grid-cols-4")}>
        {SLOTS.map((index) => {
          const url = photos[index] || "";
          if (url) {
            return (
            <div key={index} className={cn("relative overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200", compact ? "h-16" : "aspect-[4/3]")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => onChange(SLOTS.map((slot) => (slot === index ? "" : photos[slot] ?? "")))}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white"
                  aria-label={`Retirer la photo ${index + 1}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          }
          return (
            <button
              key={index}
              type="button"
              disabled={uploading || starting}
              onClick={() => void openSlot(index)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-60",
                compact ? "h-16" : "aspect-[4/3]",
              )}
            >
              {uploading || starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              <span className="text-[11px] font-semibold">Photo {index + 1}</span>
            </button>
          );
        })}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />

      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent className="max-h-[min(92vh,760px)] gap-0 overflow-y-auto rounded-3xl p-0 sm:max-w-lg">
          <div className="border-b border-slate-100 px-6 py-5">
            <DialogHeader className="text-left">
              <DialogTitle>Photographier le véhicule</DialogTitle>
              <DialogDescription>Photo {Math.min(slotRef.current + 1, 4)} sur 4. Cette photo n&apos;est pas obligatoire.</DialogDescription>
            </DialogHeader>
          </div>
          <div className="px-6 py-5">
            {uploading || starting || !stream ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                {uploading ? "Enregistrement de la photo..." : "Ouverture de la caméra..."}
              </div>
            ) : (
              <CameraCapture
                initialStream={stream}
                fileNamePrefix="fiche-reception"
                onCapture={(file) => void upload(file)}
                onCancel={close}
                onStreamChange={replaceStream}
                onNativeFallback={() => {
                  replaceStream(null);
                  setOpen(false);
                  fileRef.current?.click();
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
