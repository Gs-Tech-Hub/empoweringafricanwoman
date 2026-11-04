"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNavLinks } from "@/config/navigation";
import Brand from "@/components/ui/brand";
import MobileMenu from "./MobileMenu";

export default function SiteHeader({
  email,
  phone,
}: {
  email?: string;
  phone?: string;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return null;
  }

  return (
    <header className="relative z-40 w-full border-b border-brand-border/70 bg-brand-light/90 backdrop-blur-md">
      {email || phone ? (
        <div className="border-b border-brand-border/50">
          <address className="content-container flex flex-wrap items-center justify-center gap-x-5 gap-y-1 py-2 text-xs not-italic text-brand-muted md:justify-end">
            {email ? (
              <a className="break-all hover:text-brand-accent" href={`mailto:${email}`}>
                Email: {email}
              </a>
            ) : null}
            {phone ? (
              <a className="hover:text-brand-accent" href={`tel:${phone}`}>
                Phone: {phone}
              </a>
            ) : null}
          </address>
        </div>
      ) : null}

      <div className="content-container flex min-h-16 items-center justify-between gap-4 py-2 md:min-h-20">
        <Brand asLink size="sm" priority className="shrink-0" />

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Main">
          {mainNavLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "text-brand-accent"
                    : "text-brand-text hover:text-brand-charcoal"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <Link href="/donate" className="btn-sm button-primary hidden sm:inline-flex">
            Donate
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
