import type { Metadata } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import { WorkspaceLoading } from "@/components/ui";
import "./globals.css";

const interfaceFont = localFont({ src: "./fonts/dmsans-latin.woff2", weight: "400 800", display: "swap", variable: "--font-interface" });
const headingFont = localFont({ src: "./fonts/sora-latin.woff2", weight: "400 800", display: "swap", variable: "--font-heading" });

export const metadata: Metadata = {
  title: { default: "MindRaze AI", template: "%s | MindRaze AI" },
  description: "A Punjab Board study workspace for Classes 9 and 10 with personalized AI tutoring, curriculum quizzes, and source-linked practice from your notes.",
};

const themeScript = 'try{var mode=localStorage.getItem("mindraze.theme");if(mode==="light"||mode==="dark"||mode==="system")document.documentElement.dataset.theme=mode}catch{}';

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={interfaceFont.variable + " " + headingFont.variable} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body>
      <Suspense fallback={<WorkspaceLoading />}>
        <WorkspaceProvider><Shell>{children}</Shell></WorkspaceProvider>
      </Suspense>
    </body>
  </html>;
}
