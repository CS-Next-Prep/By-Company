import type { Metadata } from "next";
import "./globals.css";
import "./capsule-nav.css";
import "./hero-cursor.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ScrollReveal from "@/components/ScrollReveal";
import AmbientBackdrop from "@/components/AmbientBackdrop";
import { getAllCompanies } from "@/lib/data";

export const metadata: Metadata = {
  title: "ByCompany — CS-Next",
  description:
    "Company-wise LeetCode interview questions, sourced from public data. Free. No login.",
  keywords: ["LeetCode", "interview", "company-wise", "CS-Next", "coding interview"],
  openGraph: {
    title: "ByCompany — CS-Next",
    description: "Company-wise LeetCode interview questions, sourced from public data. Free.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const companies = getAllCompanies();

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href="/logo.svg" type="image/svg+xml" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        <div className="ambient-backdrop-layer" aria-hidden="true">
          <AmbientBackdrop
            colors={['#050505', '#0b1021', '#1e1128', '#3d2610', '#8c5618', '#BE830E', '#27445c']}
            type="linear"
            angle={42}
            bands={2}
            speed={0.75}
            flow={1.65}
            scale={1.35}
            softness={1}
            silk={0.42}
            grainAmount={0.055}
            grainSize={1.25}
            grainAnimated={false}
            contrast={1.02}
            saturation={1}
            variation={2.4}
            interactive
            stir={1.1}
            clickSwirl
            intro={false}
            dpr={1}
          />
        </div>
        <div className="ambient-glow" aria-hidden="true" />
        <div className="noise-overlay" aria-hidden="true" />
        <ScrollReveal />
        <SiteHeader companies={companies} />

        <a href="#main-content" className="skip-to-main" tabIndex={0}>
          Skip to main content
        </a>

        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
