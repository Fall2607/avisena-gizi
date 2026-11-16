"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signIn, signOut, type AliceUser } from "@/lib/auth";

const ALICE_AUTH_URL = process.env.ALICE_AUTH_URL ?? "https://cimahi.avisenahospitals.com";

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

  try {
    const res = await fetch(`${ALICE_AUTH_URL}/api/auth/login`, {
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

    const data = await res.json().catch(() => null);

    if (!res.ok || !data) {
      return {
        success: false,
        message: data?.message || "Email atau password salah.",
      };
    }

    const token = data.token as string | undefined;
    const user = (data.user || {}) as AliceUser;

    const nama = user.nama || user.name || user.email || trimmedEmail;
    const username = user.email || String(user.karyawan_id || trimmedEmail);
    const role = String(user.role || "STAF");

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
    console.error("Error login ke Alice:", error);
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
