"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { SignInButtonWithFallback } from "./SignInButtonWithFallback";
import { Button } from "./ui/button";
import { MenuIcon, Bell, Settings } from "lucide-react";
import Image from "next/image";

type ProformaHit = {
  id: string;
  numero: string;
  clientName: string;
  organisation: string | null;
  telephone: string | null;
  date: string;
  totalTtc: number;
  href: string;
};

function formatCfa(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(Math.round(value))} FCFA`;
}

const Header = ({ toggleSidebar }: { toggleSidebar: () => void }) => {
  const { isLoaded, isSignedIn, user } = useUser();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProformaHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isLoaded, isSignedIn, router]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search/facture-proforma?q=${encodeURIComponent(q)}`,
          { signal: controller.signal },
        );
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.success) {
          setResults([]);
          return;
        }
        setResults(json.data ?? []);
        setOpen(true);
      } catch (error) {
        if (!cancelled && (error as Error).name !== "AbortError") setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!searchRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function openProforma(hit: ProformaHit) {
    setOpen(false);
    setQuery("");
    router.push(hit.href);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 shadow-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Left Section - Logo and Menu */}
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSidebar}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gray-950 disabled:pointer-events-none disabled:opacity-50 h-9 w-9"
            >
              <MenuIcon className="h-5 w-5" />
              <span className="sr-only">Toggle sidebar</span>
            </button>
            
            <div className="flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="Logo"
                width={40}
                height={40}
                className="h-8 w-auto"
                priority
              />
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold text-gray-900">Kpandji Management</h1>
                <p className="text-xs text-gray-500">Board de gestion</p>
              </div>
            </div>
          </div>

          {/* Center Section - Search */}
          <div className="flex-1 max-w-2xl mx-4 hidden md:block" ref={searchRef}>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={query}
                placeholder="Rechercher une facture proforma..."
                aria-label="Rechercher une facture proforma"
                aria-expanded={open}
                aria-controls="facture-proforma-results"
                role="combobox"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setOpen(true);
                }}
                onFocus={() => {
                  if (query.trim().length >= 2) setOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOpen(false);
                  if (event.key === "Enter" && results[0]) {
                    event.preventDefault();
                    openProforma(results[0]);
                  }
                }}
              />
              {open && query.trim().length >= 2 ? (
                <div
                  id="facture-proforma-results"
                  role="listbox"
                  className="absolute z-50 mt-1 max-h-80 w-full overflow-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
                >
                  {searching && results.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-gray-500">Recherche...</p>
                  ) : results.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-gray-500">
                      Aucune facture proforma pour cette recherche.
                    </p>
                  ) : (
                    results.map((hit, index) => (
                      <button
                        key={hit.id}
                        type="button"
                        role="option"
                        aria-selected={index === 0}
                        className="flex w-full items-start justify-between gap-3 px-3 py-2 text-left hover:bg-gray-50"
                        onClick={() => openProforma(hit)}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-gray-900">
                            {hit.clientName}
                            {hit.organisation ? ` · ${hit.organisation}` : ""}
                          </span>
                          <span className="block truncate text-xs text-gray-500">
                            Proforma {hit.numero}
                            {hit.telephone ? ` · ${hit.telephone}` : ""}
                            {" · "}
                            {new Date(hit.date).toLocaleDateString("fr-FR")}
                          </span>
                        </span>
                        <span className="shrink-0 pt-0.5 text-xs font-medium text-gray-700">
                          {formatCfa(hit.totalTtc)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Section - User Info and Actions */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <button className="relative flex items-center justify-center p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell className="h-5 w-5" />
              <span className="sr-only">Notifications</span>

              <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-red-400"></span>
              
            </button>

            {/* Settings */}
            <button className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Settings className="h-5 w-5" />
              <span className="sr-only">Settings</span>
            </button>

            {/* User Welcome Message */}
            <div className="hidden sm:block text-right">
              {mounted && isLoaded && user ? (
                <>
                  <p className="text-sm font-medium text-gray-900">
                    Bienvenue, {user.firstName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user.emailAddresses?.[0]?.emailAddress}
                  </p>
                </>
              ) : (
                <div className="h-8 w-32 bg-gray-100 rounded animate-pulse" />
              )}
            </div>

            {/* User Authentication — mount after hydration to avoid Clerk UserButton SSR mismatch */}
            <div className="ml-2 flex h-8 min-w-8 items-center justify-center">
              {!mounted ? (
                <div
                  className="h-8 w-8 shrink-0 rounded-full bg-gray-100 animate-pulse"
                  aria-hidden
                />
              ) : (
                <>
                  <SignedIn>
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox: "h-8 w-8",
                        },
                      }}
                    />
                  </SignedIn>
                  <SignedOut>
                    <Button size="sm" variant="outline" asChild>
                      <SignInButtonWithFallback href="/sign-in">
                        Se connecter
                      </SignInButtonWithFallback>
                    </Button>
                  </SignedOut>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;