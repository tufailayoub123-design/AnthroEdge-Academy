import type { Metadata } from "next";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/source-serif-4/index.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "AnthroEdge Academy | Anthropology for UGC NET/JRF & UPSC",
  description:
    "Study anthropology through field notes, timed mock tests and guided answer writing.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "AnthroEdge Academy",
    description: "Anthropology, from fieldwork to exam day.",
    images: ["/share.png"],
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
