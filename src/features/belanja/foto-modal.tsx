"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function FotoNotaModal({ filename }: { filename: string }) {
  const [open, setOpen] = useState(false);
  const src = `/api/nota/${filename}`;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-secondary-800"
      >
        <Camera /> Lihat Foto Struk
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Foto Fisik Nota / Struk" size="lg">
        <div className="space-y-4">
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-slate-100">
            <Image
              src={src}
              alt="Foto Struk Fisik"
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 650px"
            />
          </div>
          <div className="flex justify-end">
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <ExternalLink className="size-3.5" /> Buka ukuran penuh di tab baru
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}

