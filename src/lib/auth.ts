import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "avisena_gizi_session";
export const GIZI_TOKEN_COOKIE = "gizi_token";
export const GIZI_USER_COOKIE = "gizi_user";

export type AliceUser = {
  id?: number;
  karyawan_id?: number;
  name?: string;
  nama?: string;
  email?: string;
  role?: string;
  jabatan?: string;
  unit?: string;
  [key: string]: unknown;
};

export type Session = {
  username: string;
  nama: string;
  role: string;
  token?: string;
  user?: AliceUser;
};

export function getRoleLabel(role?: string, user?: AliceUser): string {
  if (user?.jabatan) return String(user.jabatan);
  if (!role) return "Staf Gizi";
  const r = role.trim().toUpperCase();
  if (r.includes("SUPER")) return "Superadmin";
  if (r.includes("ADMIN")) return "Admin Gizi";
  if (r.includes("KEPALA")) return "Kepala Gizi";
  if (r.includes("KOORDINATOR")) return "Koordinator Gizi";
  if (r.includes("STAF") || r.includes("STAFF")) return "Staf Gizi";
  return role;
}

function encode(session: Session): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function decode(raw: string): Session | null {
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof parsed === "object" && parsed !== null && ("nama" in parsed || "username" in parsed)) {
      return parsed as Session;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();

  // 1. Cek cookie sesi utama
  const rawSession = store.get(SESSION_COOKIE)?.value;
  if (rawSession) {
    const s = decode(rawSession);
    if (s) return s;
  }

  // 2. Cek cookie gizi_user (dari Alice)
  const rawGiziUser = store.get(GIZI_USER_COOKIE)?.value;
  const token = store.get(GIZI_TOKEN_COOKIE)?.value;
  if (rawGiziUser) {
    try {
      const user = JSON.parse(decodeURIComponent(rawGiziUser)) as AliceUser;
      const nama = user.nama || user.name || user.email || "Karyawan Avisena";
      const username = user.email || String(user.karyawan_id || "karyawan");
      const role = String(user.role || "STAF");
      return {
        username,
        nama,
        role,
        token,
        user,
      };
    } catch {
      // Abaikan jika parsing gagal
    }
  }

  return null;
}

/** Wajib login. Redirect ke /login bila belum ada sesi. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function signIn(session: Session): Promise<void> {
  const store = await cookies();
  const isProd = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";

  // Simpan cookie sesi
  store.set(SESSION_COOKIE, encode(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24, // 1 hari
  });

  // Simpan cookie gizi_token & gizi_user untuk kompatibilitas penuh dengan Alice
  if (session.token) {
    store.set(GIZI_TOKEN_COOKIE, session.token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
  }

  if (session.user) {
    store.set(GIZI_USER_COOKIE, JSON.stringify(session.user), {
      httpOnly: false,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24,
    });
  }
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(GIZI_TOKEN_COOKIE);
  store.delete(GIZI_USER_COOKIE);
}

export const isAdmin = (session: Session): boolean => {
  const u = session.user;
  if (u?.is_admin === true || (u as Record<string, unknown>)?.isAdmin === true) return true;

  const roleCandidates: string[] = [];
  if (session.role) roleCandidates.push(String(session.role));
  if (u?.role) roleCandidates.push(String(u.role));
  if (u?.jabatan) roleCandidates.push(String(u.jabatan));
  if (Array.isArray(u?.roles)) {
    roleCandidates.push(
      ...u.roles.map((r: unknown) =>
        typeof r === "string"
          ? r
          : typeof r === "object" && r !== null
          ? String((r as Record<string, unknown>).name || (r as Record<string, unknown>).role || "")
          : ""
      )
    );
  }

  return roleCandidates.some((str) => {
    const r = str.trim().toUpperCase();
    return (
      r === "ADMIN" ||
      r.includes("ADMIN") ||
      r.includes("KEPALA") ||
      r.includes("SUPER") ||
      r.includes("KOORDINATOR") ||
      r.includes("MANAGER") ||
      r.includes("DIREKSI")
    );
  });
};
