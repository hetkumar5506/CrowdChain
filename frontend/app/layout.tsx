import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "CrowdChain | Decentralized Crowdfunding on Sepolia",
  description:
    "A decentralized, transparent crowdfunding platform powered by Ethereum smart contracts on Sepolia testnet.",
  metadataBase: new URL("https://crowd-chain-blond.vercel.app"),
  openGraph: {
    title: "CrowdChain | Decentralized Crowdfunding Protocol",
    description:
      "A verifiable, non-custodial crowdfunding platform with autonomous escrow vaults, milestone releases, and backer refund guarantees on Ethereum Sepolia.",
    url: "https://crowd-chain-blond.vercel.app",
    siteName: "CrowdChain",
    images: [
      {
        url: "/icon.svg",
        width: 256,
        height: 256,
        alt: "CrowdChain Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CrowdChain | Decentralized Crowdfunding on Sepolia",
    description:
      "Autonomous smart contract crowdfunding vaults on Ethereum Sepolia with milestone releases and on-chain backer receipts.",
    images: ["/icon.svg"],
  },
};

const themeScript = `
  (function() {
    try {
      var stored = localStorage.getItem('crowdchain.theme');
      var isDark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (_) {}
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={display.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
