"use client";

import { Fragment, useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { useLenis } from "@/components/SmoothScroll";

interface NavSubItem {
  label: string;
  href: string;
  // When true, render a horizontal separator below this item before the next.
  // Used to split the Services dropdown's broad outcome categories from the
  // specific concern shortcuts beneath.
  groupEnd?: boolean;
}

interface NavItem {
  label: string;
  href: string;
  dropdown?: NavSubItem[];
}

const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Services",
    href: "/services",
    dropdown: [
      { label: "Recovery Massage", href: "/services/aescape", groupEnd: true },
      { label: "Smooth & Renew", href: "/services#laser" },
      { label: "Soften & Lift", href: "/services#injectables" },
      { label: "Strengthen & Rebalance", href: "/services#wellness", groupEnd: true },
      { label: "Hair Loss", href: "/services/prp-prf-therapy" },
      { label: "Weight Loss", href: "/services/medical-weight-loss" },
      { label: "Hormones & Menopause", href: "/services/hormone-optimization" },
    ],
  },
  { label: "Membership", href: "/membership" },
  { label: "About", href: "/about" },
  { label: "Blog", href: "/blog" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const lenis = useLenis();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  // Tracks which dropdown is expanded inside the mobile menu. Independent of
  // `openDropdown` (which is for the desktop hover dropdown) so the two don't
  // step on each other at the lg breakpoint boundary.
  const [mobileOpenDropdown, setMobileOpenDropdown] = useState<string | null>(
    null,
  );
  const pathname = usePathname();

  useEffect(() => {
    if (!openDropdown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDropdown(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openDropdown]);

  useEffect(() => {
    if (isMobileMenuOpen) {
      lenis?.stop();
      return () => { lenis?.start(); };
    }
    // When the mobile menu closes, also collapse any expanded dropdown so
    // it starts fresh next time the menu opens.
    setMobileOpenDropdown(null);
  }, [isMobileMenuOpen, lenis]);

  // Pages without a dark hero image need the nav to always be in "solid" mode
  const needsSolidNav = pathname
    ? (pathname.startsWith("/blog/") && pathname !== "/blog") ||
      pathname === "/privacy-policy" ||
      pathname === "/terms-of-service"
    : false;

  const [hasScrolled, setHasScrolled] = useState(false);
  const scrolledRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      const scrolled = window.scrollY > 20;
      if (scrolled !== scrolledRef.current) {
        scrolledRef.current = scrolled;
        setHasScrolled(scrolled);
      }
      rafRef.current = null;
    });
  }, []);

  useEffect(() => {
    if (needsSolidNav) return;

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [needsSolidNav, handleScroll]);

  const isScrolled = needsSolidNav || hasScrolled || isMobileMenuOpen;

  // Home has a light/blurred hero — when transparent, show warm-dark text
  // and the solid brass CTA instead of the dark-hero cream/glass treatment.
  const isLightHero = pathname === "/";
  const transparentTextClass = isLightHero ? "text-warm-dark" : "text-cream";
  const transparentCtaClass = isLightHero
    ? "border-brass bg-brass hover:bg-brass-dark active:bg-brass-dark"
    : "border-white/25 bg-white/15 hover:bg-white/25 active:bg-white/25 backdrop-blur-md";

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 will-change-[background-color,box-shadow] transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-out ${
        isScrolled
          ? "bg-cream/95 backdrop-blur-sm shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between h-20">
          {/* Logo — inline SVG, color inherits via currentColor */}
          <div className="flex-shrink-0 lg:justify-self-start">
            <Link
              href="/"
              aria-label="Rejuvenate & Refine — Home"
              className="inline-flex items-center py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Logo
                className={`h-7 w-auto transition-colors duration-500 ${
                  isScrolled ? "text-warm-dark" : transparentTextClass
                }`}
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8 lg:justify-self-center">
            {navItems.map((item) => {
              const active = isActive(pathname ?? "/", item.href);
              const hasDropdown = !!item.dropdown?.length;
              const isOpen = openDropdown === item.label;

              const linkClass = `relative px-1 py-2 text-base font-normal tracking-wide transition-colors duration-500 group ${
                isScrolled ? "text-warm-dark" : transparentTextClass
              }`;

              const linkContent = (
                <>
                  <span className="inline-flex items-center gap-1 group-hover:text-brass transition-colors duration-300">
                    {item.label}
                    {hasDropdown && (
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </span>
                  <span
                    className={`absolute bottom-0 left-0 h-[0.125rem] bg-brass transition-all duration-300 ${
                      active ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </>
              );

              if (!hasDropdown) {
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={linkClass}
                  >
                    {linkContent}
                  </Link>
                );
              }

              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(item.label)}
                  onMouseLeave={() => setOpenDropdown(null)}
                  onFocus={() => setOpenDropdown(item.label)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setOpenDropdown(null);
                    }
                  }}
                >
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    onClick={() => setOpenDropdown(null)}
                    className={linkClass}
                  >
                    {linkContent}
                  </Link>

                  {/* Dropdown — pt-3 inside the absolute wrapper keeps the hover
                      hit-area continuous between the trigger and the panel. */}
                  <div
                    aria-hidden={!isOpen}
                    {...(!isOpen && { inert: true })}
                    className={`absolute left-1/2 top-full -translate-x-1/2 pt-3 transition-opacity duration-200 ${
                      isOpen
                        ? "visible opacity-100"
                        : "invisible opacity-0"
                    }`}
                  >
                    <div
                      role="menu"
                      aria-label={`${item.label} categories`}
                      className="min-w-[14rem] rounded-md border border-linen bg-cream py-2 shadow-lg ring-1 ring-warm-dark/5"
                    >
                      {item.dropdown!.map((sub) => (
                        <Fragment key={sub.href}>
                          <Link
                            href={sub.href}
                            role="menuitem"
                            onClick={() => setOpenDropdown(null)}
                            className="block px-5 py-2.5 text-sm tracking-wide text-warm-dark transition-colors hover:bg-linen hover:text-brass"
                          >
                            {sub.label}
                          </Link>
                          {sub.groupEnd && (
                            <div
                              role="separator"
                              aria-orientation="horizontal"
                              className="my-1 border-t border-linen"
                            />
                          )}
                        </Fragment>
                      ))}
                      <div className="mt-1 border-t border-linen pt-1">
                        <Link
                          href={item.href}
                          role="menuitem"
                          onClick={() => setOpenDropdown(null)}
                          className="block px-5 py-2.5 text-sm italic tracking-wide text-brass-label transition-colors hover:bg-linen hover:text-brass"
                        >
                          View all services
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Phone + CTA */}
          <div className="hidden lg:flex items-center gap-5 lg:justify-self-end">
            <a
              href="tel:+14693970434"
              className={`hidden xl:inline-flex items-center gap-1.5 text-sm font-medium tracking-wide transition-colors duration-500 hover:text-brass ${
                isScrolled ? "text-warm-dark" : transparentTextClass
              }`}
              aria-label="Call Rejuvenate & Refine at (469) 397-0434"
            >
              <Phone aria-hidden="true" className="h-4 w-4" />
              (469) 397-0434
            </a>
            <Button
              asChild
              size="xl"
              className={`px-6 transition-colors duration-500 text-cream ${
                isScrolled
                  ? "border-brass bg-brass hover:bg-brass-dark active:bg-brass-dark"
                  : transparentCtaClass
              }`}
            >
              <button type="button" onClick={() => window.blvd?.openBookingWidget()}>Book Your Visit</button>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`inline-flex items-center justify-center min-h-[2.75rem] min-w-[2.75rem] p-2 rounded-sm transition-colors duration-500 hover:text-brass ${
                isScrolled ? "text-warm-dark" : transparentTextClass
              }`}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu — full-screen overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 top-20 z-40 bg-warm-dark/30 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        id="mobile-menu"
        className={`lg:hidden fixed inset-x-0 top-20 z-50 bg-cream transition-all duration-300 ease-in-out overflow-hidden ${
          isMobileMenuOpen ? "max-h-[calc(100dvh-5rem)] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-6 pt-4 pb-8 space-y-1 border-t border-linen">
          {[...navItems, { label: "Contact", href: "/contact" } as NavItem].map((item) => {
            const active = isActive(pathname ?? "/", item.href);
            const hasDropdown = !!item.dropdown?.length;
            const isExpanded = mobileOpenDropdown === item.label;

            // No dropdown: plain link.
            if (!hasDropdown) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`block min-h-[2.75rem] py-3 text-base transition-colors duration-200 ${
                    active ? "text-brass-label font-medium" : "text-warm-dark hover:text-brass-label"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.label}
                </Link>
              );
            }

            // Dropdown: row becomes a button that toggles expansion. Sub-
            // items render inside an animated panel; "View all services"
            // mirrors the desktop dropdown's trailing link.
            return (
              <div key={item.label}>
                <button
                  type="button"
                  onClick={() =>
                    setMobileOpenDropdown((cur) =>
                      cur === item.label ? null : item.label,
                    )
                  }
                  aria-expanded={isExpanded}
                  aria-controls={`mobile-dropdown-${item.label}`}
                  className={`flex w-full items-center justify-between min-h-[2.75rem] py-3 text-base transition-colors duration-200 ${
                    active ? "text-brass-label font-medium" : "text-warm-dark hover:text-brass-label"
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <div
                  id={`mobile-dropdown-${item.label}`}
                  aria-hidden={!isExpanded}
                  {...(!isExpanded && { inert: true })}
                  className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
                    isExpanded ? "max-h-[40rem] opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <div className="mb-2 ml-4 space-y-0.5 border-l border-linen pl-4 pt-1">
                    {item.dropdown!.map((sub) => (
                      <Fragment key={sub.href}>
                        <Link
                          href={sub.href}
                          className="block py-2 text-sm text-warm-dark/80 transition-colors hover:text-brass-label"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            setMobileOpenDropdown(null);
                          }}
                        >
                          {sub.label}
                        </Link>
                        {sub.groupEnd && (
                          <div
                            role="separator"
                            aria-orientation="horizontal"
                            className="my-1 border-t border-linen"
                          />
                        )}
                      </Fragment>
                    ))}
                    <Link
                      href={item.href}
                      className="block py-2 text-sm italic tracking-wide text-brass-label transition-colors hover:text-brass"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setMobileOpenDropdown(null);
                      }}
                    >
                      View all services
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          <a
            href="tel:+14693970434"
            className="flex items-center gap-2 min-h-[2.75rem] py-3 text-base text-warm-dark transition-colors hover:text-brass-label"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Phone aria-hidden="true" className="h-4 w-4" />
            (469) 397-0434
          </a>
          <Button
            asChild
            size="xl"
            className="w-full mt-4 border-brass bg-brass hover:bg-brass-dark active:bg-brass-dark text-cream"
          >
            <button type="button" onClick={() => { window.blvd?.openBookingWidget(); setIsMobileMenuOpen(false); }}>
              Book Your Visit
            </button>
          </Button>
        </div>
      </div>
    </nav>
  );
}
