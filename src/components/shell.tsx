"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { BookCheck, BookOpen, BrainCircuit, ChartNoAxesCombined, ChevronDown, FileText, GraduationCap, House, LifeBuoy, ListChecks, LogOut, Mail, Menu, Moon, Settings2, Shield, Sun, UserRound, Wallet } from "lucide-react";
import { useWorkspace } from "./workspace";
import { WorkspaceLoading } from "./ui";
import { signInLink } from "@/lib/workspace-navigation";

const studyLinks = [
  { title: "Overview", href: "/dashboard", icon: House },
  { title: "My courses", href: "/courses", icon: BookOpen },
  { title: "Solutions", href: "/solutions", icon: BookCheck },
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
  { title: "Contact support", href: "/contact", icon: Mail },
];

const publicPaths = ["/", "/welcome", "/login", "/register", "/recover", "/reset-password", "/resend-confirmation", "/contact"];
type NavItem = typeof studyLinks[number];

export function Wordmark({ href = "/welcome" }: { href?: string }) {
  return <Link href={href} className="brand"><span className="brand-icon"><GraduationCap size={22} strokeWidth={1.5} aria-hidden /></span><span>MindRaze AI</span></Link>;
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
    return <Link key={href} href={href} onClick={close} className="nav-link" aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.5} aria-hidden />{title}</Link>;
  });
}

function Avatar({ name, source }: { name: string; source?: string }) {
  return <span className="avatar" aria-hidden="true">{source ? <Image src={source} alt="" width={33} height={33} unoptimized /> : name.slice(0, 1).toUpperCase()}</span>;
}

function AccountMenu({ name, avatar, subtitle, links, pathname, signOut }: { name: string; avatar?: string; subtitle: string; links: NavItem[]; pathname: string; signOut: ReactNode }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return <div className="account-menu" ref={root} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={(event) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  }}>
    <button ref={trigger} type="button" className="header-profile" aria-label="Account options" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}>
      <Avatar name={name} source={avatar} /><ChevronDown size={16} aria-hidden />
    </button>
    <div className="account-popover" id={menuId} hidden={!open}>
      <div className="account-popover-identity"><strong>{name}</strong><small>{subtitle}</small></div>
      <nav aria-label="Account options"><Navigation items={links} pathname={pathname} close={() => setOpen(false)} /></nav>
      <div className="account-popover-footer">{signOut}</div>
    </div>
  </div>;
}

function SignInGate({ pathname, notice }: { pathname: string; notice: string }) {
  const search = useSearchParams();
  return <main className="center-screen"><div className="panel gate">
    <Wordmark />
    <h1>Sign in to continue</h1>
    {notice ? <p role="status">{notice}</p> : <p>Sign in to open this page in your study workspace.</p>}
    <div className="actions">
      <Link className="button primary" href={signInLink(pathname, search.toString())}>Sign in</Link>
      <Link className="button secondary" href="/welcome">Back to home</Link>
    </div>
  </div></main>;
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, workspace, sessionNotice, storageError, signOut } = useWorkspace();
  const [menuPath, setMenuPath] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileOpen = menuPath === pathname;
  const admin = user?.admin || user?.demo;
  const links = admin ? [...accountLinks, { title: "Administration", href: "/admin", icon: Shield }] : accountLinks;
  const current = [...studyLinks, ...links].find((item) => pathname.startsWith(item.href))?.title ?? "Overview";
  const isPublic = publicPaths.includes(pathname);
  const isLanding = pathname === "/" || pathname === "/welcome";
  async function leaveWorkspace() {
    if (signingOut) return;
    setSigningOut(true);
    try { await signOut(); router.replace("/login"); }
    finally { setSigningOut(false); }
  }
  const signOutButton = <button type="button" className="nav-link sign-out-link" disabled={signingOut} onClick={() => void leaveWorkspace()}><LogOut size={19} aria-hidden />{signingOut ? "Signing out…" : user?.demo ? "Exit demo" : "Sign out"}</button>;

  if (isPublic) return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="public-header"><div className="public-bar"><Wordmark />{isLanding && <nav className="public-nav" aria-label="Home navigation"><a href="#study-tools">Study tools</a><a href="#vision">Vision</a><a href="#pricing">Plans</a></nav>}<div className="toolbar"><ThemeButton />{user ? <Link href="/dashboard" className="public-account">Dashboard</Link> : <Link href="/login" className="public-account">Sign in</Link>}{isLanding && <details className="public-menu"><summary className="icon-button" aria-label="Home navigation menu"><Menu size={18} aria-hidden /></summary><nav aria-label="Mobile home navigation" onClick={(event) => { if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.closest("details")?.removeAttribute("open"); }}><a href="#study-tools">Study tools</a><a href="#vision">Vision</a><a href="#pricing">Plans</a></nav></details>}</div></div></header>
    <main id="main">{children}</main>
  </>;

  if (!ready) return <WorkspaceLoading />;

  if (!user) return <SignInGate pathname={pathname} notice={sessionNotice} />;

  return <div className={pathname === "/tutor" ? "app-shell tutor-shell" : "app-shell"}>
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Wordmark href="/dashboard" />
      <nav aria-label="Workspace navigation"><p className="nav-label">Workspace</p><Navigation items={studyLinks} pathname={pathname} />
      <p className="nav-label account-label">Account</p><Navigation items={links} pathname={pathname} />{signOutButton}</nav>
      <div className="sidebar-foot"><Avatar name={workspace.profile.name} source={workspace.profile.avatar} /><div><strong>{workspace.profile.name}</strong><small>{workspace.profile.grade}{user.demo && " · Demo"}</small></div></div>
    </aside>
    <div className="app-body">
      <header className="topbar"><div className="toolbar"><button ref={menuButton} className="icon-button mobile-menu" type="button" aria-label="Navigation menu" aria-expanded={mobileOpen} aria-controls="mobile-nav" onClick={() => setMenuPath(mobileOpen ? "" : pathname)}><Menu size={22} /></button><span className="breadcrumb">Workspace <span>/</span> <strong>{current}</strong></span><div className="mobile-brand"><Wordmark href="/dashboard" /></div></div><div className="toolbar"><ThemeButton /><AccountMenu key={pathname} name={workspace.profile.name} avatar={workspace.profile.avatar} subtitle={workspace.profile.grade + (user.demo ? " · Demo" : "")} links={links} pathname={pathname} signOut={signOutButton} /></div></header>
      <nav id="mobile-nav" className="mobile-nav" hidden={!mobileOpen} aria-label="Mobile workspace navigation" onKeyDown={(event) => {
        if (event.key === "Escape") { setMenuPath(""); menuButton.current?.focus(); }
      }}><Navigation items={[...studyLinks, ...links]} pathname={pathname} close={() => setMenuPath("")} />{signOutButton}</nav>
      <main id="main" className="page-content">
        {sessionNotice && <p className="notice warning" role="status">{sessionNotice}</p>}
        {storageError && <p className="notice warning" role="alert">This browser could not save your changes. Free storage before leaving the workspace.</p>}
        {children}
      </main>
    </div>
  </div>;
}
