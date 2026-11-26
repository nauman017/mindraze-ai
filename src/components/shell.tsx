"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, BrainCircuit, ChartNoAxesCombined, ChevronDown, FileText, GraduationCap, House, LifeBuoy, ListChecks, Menu, Moon, Settings2, Shield, Sun, UserRound, Wallet } from "lucide-react";
import { useWorkspace } from "./workspace";

const studyLinks = [
  { title: "Overview", href: "/dashboard", icon: House },
  { title: "My courses", href: "/courses", icon: BookOpen },
  { title: "AI tutor", href: "/tutor", icon: BrainCircuit },
  { title: "Notes studio", href: "/notes", icon: FileText },
  { title: "Practice zone", href: "/practice", icon: ListChecks },
  { title: "My progress", href: "/progress", icon: ChartNoAxesCombined },
];

const accountLinks = [
  { title: "Profile", href: "/profile", icon: UserRound },
  { title: "Subscription", href: "/subscription", icon: Wallet },
  { title: "Settings", href: "/settings", icon: Settings2 },
  { title: "Help", href: "/help", icon: LifeBuoy },
];

const publicPaths = ["/", "/welcome", "/login", "/register", "/recover", "/reset-password"];
type NavItem = typeof studyLinks[number];

export function Wordmark({ href = "/welcome" }: { href?: string }) {
  return <Link href={href} className="brand"><span className="brand-icon"><GraduationCap size={23} aria-hidden /></span><span>MindRaze<span className="brand-ai"> AI</span></span></Link>;
}

export function ThemeButton() {
  const { theme, setTheme } = useWorkspace();
  const [systemDark, setSystemDark] = useState(false);
  const dark = theme === "dark" || (theme === "system" && systemDark);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemDark(media.matches);
    media.addEventListener("change", sync);
    queueMicrotask(sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return <button type="button" className="icon-button" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
    title={dark ? "Switch to light theme" : "Switch to dark theme"}
    onClick={() => setTheme(dark ? "light" : "dark")}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>;
}

function Navigation({ items, pathname, close }: { items: NavItem[]; pathname: string; close?: () => void }) {
  return items.map(({ title, href, icon: Icon }) => {
    const active = pathname === href || pathname.startsWith(href + "/") || (href === "/dashboard" && pathname === "/");
    return <Link key={href} href={href} onClick={close} className="nav-link" aria-current={active ? "page" : undefined}><Icon size={19} aria-hidden />{title}</Link>;
  });
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, ready, workspace, sessionNotice, storageError } = useWorkspace();
  const [menuPath, setMenuPath] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileOpen = menuPath === pathname;
  const admin = user?.admin && !user?.demo;
  const links = admin ? [...accountLinks, { title: "Administration", href: "/admin", icon: Shield }] : accountLinks;
  const current = [...studyLinks, ...links].find((item) => pathname.startsWith(item.href))?.title ?? "Overview";
  const isPublic = publicPaths.includes(pathname) && (pathname !== "/" || !user);

  if (isPublic) return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="public-header"><div className="public-bar"><Wordmark /><div className="toolbar"><ThemeButton />{user ? <Link href="/dashboard" className="button primary">Dashboard</Link> : <Link href="/login" className="button secondary">Sign in</Link>}</div></div></header>
    <main id="main">{children}</main>
  </>;

  if (!ready) return <main className="center-screen" aria-busy="true">Loading workspace…</main>;

  if (!user) return <main className="center-screen"><div className="panel gate"><Wordmark /><h1>Sign in to continue</h1><p>{sessionNotice || "Open your MindRaze AI workspace to access this page."}</p><Link className="button primary" href={"/login?next=" + encodeURIComponent(pathname)}>Sign in</Link><Link className="button secondary" href="/welcome">Back to home</Link></div></main>;

  return <div className="app-shell">
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Wordmark href="/dashboard" />
      <nav aria-label="Workspace navigation"><p className="nav-label">Workspace</p><Navigation items={studyLinks} pathname={pathname} />
      <p className="nav-label account-label">Account</p><Navigation items={links} pathname={pathname} /></nav>
      <div className="sidebar-foot"><span className="avatar">{workspace.profile.name.slice(0, 1).toUpperCase()}</span><div><strong>{workspace.profile.name}</strong><small>{workspace.profile.grade}{user.demo && " · Demo"}</small></div></div>
    </aside>
    <div className="app-body">
      <header className="topbar"><div className="toolbar"><button ref={menuButton} className="icon-button mobile-menu" type="button" aria-label="Navigation menu" aria-expanded={mobileOpen} aria-controls="mobile-nav" onClick={() => setMenuPath(mobileOpen ? "" : pathname)}><Menu size={22} /></button><span className="breadcrumb">Workspace <span>/</span> <strong>{current}</strong></span><div className="mobile-brand"><Wordmark href="/dashboard" /></div></div><div className="toolbar"><ThemeButton /><Link className="header-profile" href="/profile" aria-label="Open profile"><span className="avatar">{workspace.profile.name.slice(0, 1).toUpperCase()}</span><ChevronDown size={16} aria-hidden /></Link></div></header>
      <nav id="mobile-nav" className="mobile-nav" hidden={!mobileOpen} aria-label="Mobile workspace navigation" onKeyDown={(event) => {
        if (event.key === "Escape") { setMenuPath(""); menuButton.current?.focus(); }
      }}><Navigation items={[...studyLinks, ...links]} pathname={pathname} close={() => setMenuPath("")} /></nav>
      <main id="main" className="page-content">
        {sessionNotice && <p className="notice warning" role="status">{sessionNotice}</p>}
        {storageError && <p className="notice warning" role="alert">This browser could not save your changes. Free storage before leaving the workspace.</p>}
        {children}
      </main>
    </div>
  </div>;
}
