import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MindRaze AI", template: "%s | MindRaze AI" },
  description: "A Mathematics and English study workspace for Class 9 and Class 10 students.",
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
