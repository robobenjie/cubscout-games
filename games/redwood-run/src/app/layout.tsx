import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Redwood Run",
  description: "Ride a red dragon through a pixelated redwood forest.",
};

export const viewport: Viewport = { themeColor: "#101a16" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
