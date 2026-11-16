"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, LogIn, Mail, ShieldAlert, Sparkles } from "lucide-react";
import { loginGiziAction } from "@/server/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    const res = await loginGiziAction(email, password);
    setLoading(false);

    if (res.success) {
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.push(target);
      router.refresh();
    } else {
      setErrorMessage(res.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
      {/* Alert Error */}
      {errorMessage && (
        <div
          role="alert"
          className="alert alert-error alert-soft flex items-center gap-2.5 rounded-xl py-2.5 text-xs animate-pop-in"
        >
          <ShieldAlert className="size-4 shrink-0 text-error" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Input Email */}
      <fieldset className="fieldset">
        <legend className="fieldset-legend text-xs font-semibold text-secondary-900">
          Email Karyawan <span className="text-accent-600">*</span>
        </legend>
        <label className="input w-full flex items-center gap-2.5 rounded-xl border border-line bg-base-100 px-3.5 py-2 text-sm transition-all focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
          <Mail className="size-4 shrink-0 text-ink-muted" />
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@avisenahospitals.com"
            autoComplete="email"
            className="grow bg-transparent text-sm text-secondary-900 placeholder:text-ink-muted/50 focus:outline-none"
            required
          />
        </label>
      </fieldset>

      {/* Input Password */}
      <fieldset className="fieldset">
        <legend className="fieldset-legend text-xs font-semibold text-secondary-900">
          Password <span className="text-accent-600">*</span>
        </legend>
        <label className="input w-full flex items-center gap-2.5 rounded-xl border border-line bg-base-100 px-3.5 py-2 text-sm transition-all focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
          <Lock className="size-4 shrink-0 text-ink-muted" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            className="grow bg-transparent text-sm text-secondary-900 placeholder:text-ink-muted/50 focus:outline-none"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="btn btn-ghost btn-xs btn-circle text-ink-muted hover:text-secondary-900 transition-colors"
            tabIndex={-1}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          >
            {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          </button>
        </label>
      </fieldset>

      {/* Tombol Submit */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full rounded-xl text-white font-bold shadow-xs flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="loading loading-spinner loading-sm" />
              <span>Memverifikasi ke Alice...</span>
            </>
          ) : (
            <>
              <LogIn className="size-4" />
              <span>Masuk ke Sistem Gizi</span>
            </>
          )}
        </button>
      </div>

      {/* Informasi Alice SSO */}
      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-primary-200/70 bg-primary-50/50 p-3 text-xs text-primary-900">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-500 text-white shadow-xs">
          <Sparkles className="size-3.5" />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="font-bold text-primary-950">Alice HRIS Single Sign-On</p>
          <p className="truncate text-[11px] text-primary-700">Akun terpusat RSU Avisena Cimahi</p>
        </div>
      </div>
    </form>
  );
}
