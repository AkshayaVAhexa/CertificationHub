import type { Metadata } from "next";
import { AppShell } from "@/components/ui";
import "@/app/globals.css";

const appName = process.env.NEXT_PUBLIC_APP_NAME || "Maverick Certification Hub";
const appDescription =
  process.env.NEXT_PUBLIC_APP_DESCRIPTION ||
  "Award-ready GenAI certification orchestration with premium workflow guidance.";

export const metadata: Metadata = {
  title: appName,
  description: appDescription,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
