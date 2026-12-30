"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signIn, signOut, type AliceUser } from "@/lib/auth";

const ALICE_AUTH_URL = (process.env.ALICE_AUTH_URL ?? "https://cimahi.avisenahospitals.com").replace(/\/+$/, "");

export type LoginResult = {
  success: boolean;
  message: string;
  user?: AliceUser;
};

/**
 * Server Action autentikasi terpusat via Alice HRIS RSU Avisena Cimahi
 * Endpoint: POST https://cimahi.avisenahospitals.com/api/auth/login
 */
export async function loginGiziAction(email: string, pass: string): Promise<LoginResult> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !pass) {
    return { success: false, message: "Email dan password wajib diisi." };
  }

  const endpoint = `${ALICE_AUTH_URL}/api/auth/login`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        identifier: trimmedEmail,
        password: pass,
      }),
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") ?? "";
    const rawText = await res.text();
    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      data = null;
    }

    if (!res.ok || !data) {
      console.error("[AUTH] Login gagal dari Alice:", {
        endpoint,
        status: res.status,
        contentType,
        preview: rawText.slice(0, 300),
      });
      return {
        success: false,
        message:
          (typeof data?.message === "string" && data.message) ||
          (res.status >= 400 && !contentType.includes("application/json")
            ? `Respons tidak valid dari server Alice (HTTP ${res.status}).`
            : "Email atau password salah."),
      };
    }

    const token = typeof data.token === "string" ? data.token : undefined;
    const user = ((data.user as AliceUser | undefined) ?? {}) as AliceUser;

    const nama = user.nama || user.name || user.email || trimmedEmail;
    const username = user.email || String(user.karyawan_id || trimmedEmail);
    const role = String(user.role || "STAF");

    console.info("[AUTH] Login Alice berhasil:", {
      endpoint,
      username,
      role,
      hasToken: Boolean(token),
    });

    // Simpan sesi gizi dan token Alice
    await signIn({
      username,
      nama,
      role,
      token,
      user,
    });

    return {
      success: true,
      user,
      message: "Login berhasil! Kredensial Alice terverifikasi.",
    };
  } catch (error: unknown) {
    console.error("[AUTH] Error koneksi ke Alice:", { endpoint, error });
    return {
      success: false,
      message: "Gagal terhubung ke server Alice production (koneksi jaringan).",
    };
  }
}

export async function logoutAction(): Promise<void> {
  await signOut();
  redirect("/login");
}
