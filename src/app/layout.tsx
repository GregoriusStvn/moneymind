import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MoneyMind — Pencatat Keuangan Pribadi",
    template: "%s · MoneyMind",
  },
  description:
    "Catat pemasukan, pengeluaran, multi-dompet (Cash, Bank, QRIS), anggaran bulanan, target tabungan, serta hutang & piutang secara tersinkronisasi di cloud.",
  applicationName: "MoneyMind",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MoneyMind",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#08110e" },
  ],
};

// Minimal FOUC-prevention script synced with <meta name="color-scheme">
const themeInitScript = `(function(){try{var s=localStorage.getItem('moneymind-theme');var m=document.querySelector('meta[name="color-scheme"]');if(s==='dark'||s==='light'){if(m)m.content=s;document.documentElement.classList.toggle('dark',s==='dark');}else{if(m)m.content='light dark';document.documentElement.classList.toggle('dark',window.matchMedia('(prefers-color-scheme: dark)').matches);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={plusJakartaSans.variable}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <ThemeProvider>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              className:
                "!rounded-xl !border !border-border !bg-surface !text-foreground !shadow-md",
            }}
          />
          <PwaRegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
