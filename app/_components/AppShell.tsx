"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AppIcon, type IconName } from "./icons";

type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: IconName;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    description: "Desk overview",
    icon: "dashboard",
  },
  {
    href: "/families",
    label: "Families",
    description: "Register and view families",
    icon: "families",
  },
  {
    href: "/stock",
    label: "Stock",
    description: "Track ration inventory",
    icon: "stock",
  },
  {
    href: "/distribution",
    label: "Distribution",
    description: "Give monthly ration",
    icon: "distribution",
  },
  {
    href: "/report",
    label: "Monthly Report",
    description: "Review and export totals",
    icon: "report",
  },
];

const PAGE_META: Record<string, { eyebrow: string; title: string }> = {
  "/": { eyebrow: "Welfare Desk", title: "Dashboard" },
  "/families": { eyebrow: "Family Registry", title: "Families" },
  "/stock": { eyebrow: "Inventory", title: "Stock" },
  "/distribution": { eyebrow: "Ration Handout", title: "Distribution" },
  "/report": { eyebrow: "Reporting", title: "Monthly Report" },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = PAGE_META[pathname] ?? PAGE_META["/"];

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="app-shell">
      <aside
        id="app-sidebar"
        className={`sidebar ${menuOpen ? "is-open" : ""}`}
        aria-label="Main navigation"
      >
        <Link href="/" className="sidebar-brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <AppIcon name="heart" size={22} />
          </span>
          <span className="brand-copy">
            <span className="brand-title">Ration Desk</span>
            <span className="brand-subtitle">Welfare Management</span>
          </span>
        </Link>

        <nav className="sidebar-nav" aria-label="Primary">
          <p className="nav-label">Workspace</p>
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`nav-link ${active ? "is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="nav-icon">
                      <AppIcon name={item.icon} size={19} />
                    </span>
                    <span className="nav-copy">
                      <span className="nav-title">{item.label}</span>
                      <span className="nav-description">{item.description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-note">
            <span className="sidebar-note-icon">
              <AppIcon name="info" size={18} />
            </span>
            <div>
              <p className="sidebar-note-title">Monthly ration program</p>
              <p className="sidebar-note-text">
                One handout per eligible family each calendar month.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button menu-button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-controls="app-sidebar"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((current) => !current)}
            >
              <AppIcon name={menuOpen ? "close" : "menu"} size={22} />
            </button>
            <div className="topbar-heading">
              <span className="topbar-eyebrow">{meta.eyebrow}</span>
              <span className="topbar-title">{meta.title}</span>
            </div>
          </div>

          <div className="topbar-right">
            <span className="topbar-status">
              <span className="status-dot" />
              Desk open
            </span>
            <div className="user-chip">
              <span className="user-avatar">RD</span>
              <span className="user-copy">
                <span className="user-name">Welfare Desk</span>
                <span className="user-role">Karachi</span>
              </span>
            </div>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
