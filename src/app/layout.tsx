import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Kontrol Belanja Gizi · RSU Avisena Cimahi",
    template: "%s · Kontrol Belanja Gizi",
  },
  description: "Sistem pencatatan dan analisa belanja bahan makanan Instalasi Gizi RSU Avisena Cimahi",
};

export const viewport: Viewport = {
  themeColor: "#00A99D",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-theme="avisena">
      <body className="min-h-dvh font-sans">
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{ classNames: { toast: "font-sans" } }}
        />
      </body>
    </html>
  );
}

