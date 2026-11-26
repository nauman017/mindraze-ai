"use client";

import { Dashboard } from "@/components/dashboard";
import { Landing } from "@/components/landing";
import { useWorkspace } from "@/components/workspace";

export default function Home() {
  const { user } = useWorkspace();
  return user ? <Dashboard /> : <Landing />;
}
