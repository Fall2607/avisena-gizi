import type { Metadata } from "next";
import Image from "next/image";
import { BarChart3, ClipboardList, TrendingUp } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Panel brand */}
      <section className="relative hidden overflow-hidden bg-secondary-800 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -left-24 -top-24 size-[420px] rounded-full bg-primary-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-[380px] rounded-full bg-accent-500/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg">
            <Image src="/logo-mark.png" alt="" width={40} height={40} priority />
          </div>
          <div className="leading-tight text-white">
            <p className="text-sm font-bold">RSU Avisena Cimahi</p>
            <p className="text-xs text-white/60">Instalasi Gizi</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white">
            Belanja dapur terkontrol, <span className="text-primary-300">anggaran terjaga.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/70">
            Catat setiap nota belanja bahan makanan harian, pantau pergerakan harga, dan bandingkan realisasi
            terhadap anggaran — dalam satu tempat.
          </p>

          <ul className="mt-10 space-y-4">
            {[
              { icon: ClipboardList, text: "Input nota belanja cepat per supplier" },
              { icon: TrendingUp, text: "Deteksi kenaikan harga otomatis" },
              { icon: BarChart3, text: "Analisa realisasi vs anggaran bulanan" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-4 text-primary-200" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} RSU Avisena Cimahi</p>
      </section>

      {/* Form Panel */}
      <section className="flex items-center justify-center bg-base-200/40 p-4 sm:p-8 lg:p-12">
        <div className="card w-full max-w-[420px] bg-base-100 card-border shadow-card animate-pop-in">
          <div className="card-body p-6 sm:p-8">
            {/* Header Form */}
            <div className="flex items-center justify-between border-b border-line/60 pb-5">
              <Image
                src="/logo-avisena.png"
                alt="RSU Avisena Cimahi"
                width={80}
                height={92}
                priority
                className="h-12 w-auto object-contain"
              />
              <span className="badge badge-soft badge-primary text-[11px] font-bold">
                Instalasi Gizi
              </span>
            </div>

            <div className="mt-4">
              <h2 className="text-xl font-extrabold tracking-tight text-secondary-900 sm:text-2xl">
                Masuk ke Sistem
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Sistem Kontrol Belanja Harian & Monitoring Anggaran
              </p>
            </div>

            <LoginForm next={next} />
          </div>
        </div>
      </section>
    </main>
  );
}

