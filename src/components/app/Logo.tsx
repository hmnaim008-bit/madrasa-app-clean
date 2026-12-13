import { Moon } from "lucide-react";

export function Logo({ src, className = "h-9 w-9", iconClass = "h-5 w-5" }: { src?: string | null | undefined; className?: string; iconClass?: string }) {
  if (src) return <img src={src} alt="লোগো" className={className + " shrink-0 rounded-lg object-contain"} />;
  return (
    <div className={className + " flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"}>
      <Moon className={iconClass} />
    </div>
  );
}
