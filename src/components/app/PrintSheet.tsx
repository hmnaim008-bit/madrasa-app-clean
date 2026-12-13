import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Full-screen print preview. Rendered at body level so @media print can hide the app shell. */
export function PrintSheet({ title, printLabel, onClose, children }: { title: string; printLabel: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.classList.add("print-open");
    return () => { window.removeEventListener("keydown", k); document.body.classList.remove("print-open"); };
  }, [onClose]);
  return createPortal(
    <div className="print-root fixed inset-0 z-50 overflow-y-auto bg-black/60" role="dialog" aria-modal="true" aria-label={title}>
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-2 bg-background px-4 py-3 shadow">
        <h2 className="min-w-0 truncate font-semibold">{title}</h2>
        <div className="flex shrink-0 gap-2">
          <Button onClick={() => window.print()}><Printer className="h-4 w-4" />{printLabel}</Button>
          <Button variant="outline" size="icon" aria-label="বন্ধ করুন" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="print-body p-4 sm:p-8">{children}</div>
    </div>,
    document.body,
  );
}
