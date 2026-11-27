import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AerovaProvider } from "@/app-state";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Air quality overview · Aerova AI",
    template: "%s · Aerova AI",
  },
  description:
    "Urban air quality, practical household routines and sustainable travel. Intelligent air. Healthier lives.",
  icons: { icon: "/mark.svg" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <body>
        <AerovaProvider>{children}</AerovaProvider>
      </body>
    </html>
  );
}
