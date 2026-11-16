import Link from "next/link";
import { SearchX } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <EmptyState
        icon={SearchX}
        title="Data tidak ditemukan"
        description="Data yang Anda cari mungkin sudah dihapus atau alamatnya salah."
        action={
          <Link href="/dashboard" className={buttonClasses("primary")}>
            Kembali ke Dashboard
          </Link>
        }
      />
    </Card>
  );
}

