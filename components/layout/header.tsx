"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { siteConfig } from "@/lib/config/site";
import { INDUSTRY_SOLUTIONS, SOLUTIONS_ENABLED } from "@/lib/content/industry-solutions";
// Buscador en vivo: se descarga al primer clic en la lupa.
const SearchPanel = dynamic(() => import("./search-panel").then((m) => m.SearchPanel), {
  ssr: false,
});
import { QuoteButton } from "@/components/quote/quote-button";

const NAV_LINKS = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/servicio-tecnico", label: "Servicio técnico" },
  { href: "/empresa", label: "Empresa" },
  { href: "/contacto", label: "Contacto" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [solucionesOpen, setSolucionesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  if (searchOpen && !searchMounted) setSearchMounted(true);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex shrink-0 items-center"
        >
          {/* SVG estatico: no necesita el optimizador de next/image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-header.svg"
            alt={siteConfig.name}
            width={135}
            height={40}
            className="h-9 w-auto sm:h-10"
          />
        </Link>

        {/* Nav de escritorio */}
        <nav className="hidden items-center gap-6 lg:flex">
          <Link
            href="/catalogo"
            className="text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            Catálogo
          </Link>

          {SOLUTIONS_ENABLED && (
          <div
            className="relative"
            onMouseEnter={() => setSolucionesOpen(true)}
            onMouseLeave={() => setSolucionesOpen(false)}
          >
            <button
              type="button"
              className="flex cursor-pointer items-center gap-1 text-sm font-medium text-secondary transition-colors hover:text-primary"
              aria-expanded={solucionesOpen}
            >
              Soluciones
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
            {solucionesOpen && (
              <div className="absolute left-1/2 top-full w-64 -translate-x-1/2 pt-3">
                <div className="rounded-lg border border-border bg-white p-2 shadow-lg">
                  {INDUSTRY_SOLUTIONS.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/soluciones/${s.slug}`}
                      className="block cursor-pointer rounded-md px-3 py-2 text-sm text-secondary transition-colors hover:bg-muted hover:text-primary"
                    >
                      {s.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}

          <Link
            href="/servicio-tecnico"
            className="text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            Servicio técnico
          </Link>
          <Link
            href="/empresa"
            className="text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            Empresa
          </Link>
          <Link
            href="/contacto"
            className="text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            Contacto
          </Link>
          <Link
            href="/contacto"
            className="cursor-pointer rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary"
          >
            Pedí tu Cotización
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          {/* Buscador instantaneo */}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setOpen(false);
            }}
            aria-expanded={searchOpen}
            aria-label="Buscar productos"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-primary transition-colors hover:bg-muted"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
            </svg>
          </button>

          <QuoteButton />

          {/* Boton hamburguesa (mobile) */}
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v);
              setSearchOpen(false);
            }}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-primary lg:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {searchMounted && <SearchPanel open={searchOpen} onClose={closeSearch} />}

      {/* Panel mobile */}
      {open && (
        <nav
          id="mobile-menu"
          className="border-t border-border bg-white px-4 py-3 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-2 py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-muted hover:text-primary"
                >
                  {link.label}
                </Link>
                {SOLUTIONS_ENABLED && link.href === "/catalogo" && (
                  <ul className="ml-3 flex flex-col gap-0.5 border-l border-border pl-3">
                    {INDUSTRY_SOLUTIONS.map((s) => (
                      <li key={s.slug}>
                        <Link
                          href={`/soluciones/${s.slug}`}
                          onClick={() => setOpen(false)}
                          className="block rounded-md px-2 py-1.5 text-sm text-secondary transition-colors hover:bg-muted hover:text-primary"
                        >
                          {s.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <Link
            href="/contacto"
            onClick={() => setOpen(false)}
            className="mt-3 block cursor-pointer rounded-md bg-accent px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-primary"
          >
            Pedí tu Cotización
          </Link>
        </nav>
      )}
    </header>
  );
}
