"use client";

import { useRouter } from "next/navigation";
import { Laptop, LogOut, Moon, Sun } from "lucide-react";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";

const appearances = [{ id: "system", label: "Follow system", Icon: Laptop }, { id: "light", label: "Light", Icon: Sun }, { id: "dark", label: "Dark", Icon: Moon }] as const;

export default function SettingsPage() {
  const { theme, setTheme, signOut, user } = useWorkspace();
  const router = useRouter();
  return <><PageHeading title="Settings" description="Choose how MindRaze looks and manage this session." />
    <section className="panel form-panel"><h2>Appearance</h2><p>Your preference is saved on this browser.</p><div className="theme-options" role="group" aria-label="Theme preference">
      {appearances.map(({ id, label, Icon }) => <button key={id} className="button secondary" aria-pressed={theme === id} onClick={() => setTheme(id)}><Icon size={18} />{label}</button>)}
    </div></section>
    <section className="panel form-panel spaced"><h2>Session</h2><p>{user?.demo ? "Demo workspace · browser-local study data" : "Signed in as " + user?.email}</p>
      <button className="button secondary" onClick={async () => { await signOut(); router.replace("/welcome"); }}><LogOut size={18} />{user?.demo ? "Exit demo" : "Sign out"}</button>
    </section>
  </>;
}
