"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Ruler,
  ShoppingBasket,
  Tags,
  TrendingUp,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Ringkasan",
    items: [{ href: "/dashboard", label: "Dashboard Analisa", icon: LayoutDashboard }],
  },
  {
    title: "Transaksi",
    items: [
      { href: "/belanja", label: "Daftar Belanja", icon: ClipboardList, exact: true },
      { href: "/belanja/baru", label: "Input Belanja", icon: ShoppingBasket },
    ],
  },
  {
    title: "Analisa",
    items: [
      { href: "/analisa-harga", label: "Analisa Harga", icon: TrendingUp },
      { href: "/laporan", label: "Laporan & Export", icon: FileSpreadsheet },
    ],
  },
  {
    title: "Master Data",
    items: [
      { href: "/master/bahan", label: "Bahan Makanan", icon: Boxes },
      { href: "/master/kategori", label: "Kategori", icon: Tags },
      { href: "/master/satuan", label: "Satuan", icon: Ruler },
      { href: "/master/supplier", label: "Supplier", icon: Truck },
      { href: "/anggaran", label: "Anggaran", icon: PiggyBank },
    ],
  },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href || (/^\/belanja\/\d+/.test(pathname) && item.href === "/belanja");
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

type SidebarProps = { nama: string; roleLabel: string; isAdmin?: boolean };

export function Sidebar({ nama, roleLabel, isAdmin = false }: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const navGroups = NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      // Halaman anggaran hanya tampil untuk role Admin
      if (item.href === "/anggaran" && !isAdmin) return false;
      return true;
    }),
  }));

  const initials = nama
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const content = (
    <div className="flex h-full flex-col bg-base-100">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-line/60">
        <div className="flex size-10 items-center justify-center rounded-xl bg-white p-1 shadow-card ring-1 ring-line">
          <Image src="/logo-mark.png" alt="" width={34} height={34} priority />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-extrabold tracking-tight text-secondary-900">Kontrol Belanja Gizi</p>
          <p className="truncate text-[11px] font-medium text-ink-muted">RSU Avisena Cimahi</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted/80">
              {group.title}
            </p>
            <ul className="menu menu-sm w-full p-0 gap-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-150",
                        active
                          ? "bg-primary-50 text-primary-700 active font-bold"
                          : "text-ink hover:bg-secondary-50/80 hover:text-secondary-800",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0 transition-colors",
                          active ? "text-primary-600" : "text-ink-muted",
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="avatar placeholder">
            <div className="flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-content text-xs font-bold">
              <span>{initials}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-bold text-secondary-900">{nama}</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="truncate text-[11px] text-ink-muted">{roleLabel}</span>
              <span
                className={cn(
                  "badge badge-xs font-semibold px-1.5 py-0.5",
                  isAdmin ? "badge-primary text-[10px]" : "badge-ghost text-[10px]"
                )}
              >
                {isAdmin ? "Admin" : "Staf"}
              </span>
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="btn btn-ghost btn-sm btn-circle text-ink-muted hover:bg-error/10 hover:text-error"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-base-100/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <Image src="/logo-mark.png" alt="" width={28} height={28} />
          <span className="text-sm font-extrabold text-secondary-900">Kontrol Belanja Gizi</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-ghost btn-sm btn-square text-secondary-800"
          aria-label="Buka menu"
        >
          <Menu className="size-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-secondary-900/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-pop-in bg-base-100 shadow-pop">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-ghost btn-sm btn-circle absolute right-3 top-4 text-ink-muted"
              aria-label="Tutup menu"
            >
              <X className="size-4" />
            </button>
            {content}
          </aside>
        </div>
      )}

      {/* Desktop */}
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-line bg-base-100 lg:block">
        {content}
      </aside>
    </>
  );
}
