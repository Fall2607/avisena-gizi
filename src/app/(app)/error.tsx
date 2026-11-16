"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="mx-auto mt-10 max-w-lg p-8 text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
        <AlertTriangle className="size-6" />
      </div>
      <h2 className="text-lg font-bold text-secondary-900">Terjadi kesalahan</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Halaman tidak dapat dimuat. Periksa koneksi database lalu coba lagi.
        {error.digest && <span className="mt-2 block font-mono text-xs">Kode: {error.digest}</span>}
      </p>
      <Button onClick={reset} className="mt-6">
        <RotateCcw /> Coba lagi
      </Button>
    </Card>
  );
}

