import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MindRaze AI", template: "%s | MindRaze AI" },
  description: "A Punjab Board study workspace for Classes 9 and 10 with personalized AI tutoring, curriculum quizzes, and source-linked practice from your notes.",
};

const themeScript = 'try{var mode=localStorage.getItem("mindraze.theme");if(mode==="light"||mode==="dark"||mode==="system")document.documentElement.dataset.theme=mode}catch{}';

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body>
      <Suspense fallback={<main className="center-screen">Loading workspace…</main>}>
        <WorkspaceProvider><Shell>{children}</Shell></WorkspaceProvider>
      </Suspense>
    </body>
  </html>;
}
