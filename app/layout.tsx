import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { getLandingData, getPages } from "@/lib/strapi";
import { CampusLayout } from "@/app/components/template/CampusLayout";
import NextTopLoader from 'nextjs-toploader';
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Universitas Saintek Muhammadiyah — Unggul, Sinergi, Madani",
  description:
    "Website resmi Universitas Saintek Muhammadiyah. Program studi unggulan, biaya terjangkau, pengumuman dan informasi kampus. Sumber: saintekmu.ac.id",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [campus, pages] = await Promise.all([
    getLandingData(),
    getPages().catch(() => []),
  ]);

  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${sourceSans.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <NextTopLoader
          color="#14b8a6"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #14b8a6,0 0 5px #14b8a6"
        />
        <CampusLayout campus={campus} pages={pages}>{children}</CampusLayout>
      </body>
    </html>
  );
}
