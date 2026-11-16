"use client";

import { Printer } from "lucide-react";
import { Button, type ButtonProps } from "./button";

export function PrintButton({ label = "Cetak", ...props }: ButtonProps & { label?: string }) {
  return (
    <Button
      variant="outline"
      onClick={() => window.print()}
      className="no-print"
      {...props}
    >
      <Printer /> {label}
    </Button>
  );
}

