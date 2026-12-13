import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bn } from "@/lib/madrasa";

export function PaginationControls({ page, pageCount, onPage }: { page: number; pageCount: number; onPage: (page: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-between gap-3" aria-label="পৃষ্ঠা">
      <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronRight className="h-4 w-4" />আগের
      </Button>
      <span className="text-sm text-muted-foreground">পৃষ্ঠা {bn(page)} / {bn(pageCount)}</span>
      <Button type="button" variant="outline" size="sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
        পরের<ChevronLeft className="h-4 w-4" />
      </Button>
    </nav>
  );
}
