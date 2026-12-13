import { useQuery } from "@tanstack/react-query";
import { User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

/** Private student photos use short-lived signed URLs, cached by React Query. */
export function StudentAvatar({ name, photoPath, className = "h-10 w-10", iconClass = "h-5 w-5" }: {
  name: string;
  photoPath?: string | null;
  className?: string;
  iconClass?: string;
}) {
  const isDirect = !!photoPath && /^(?:https?:|data:)/.test(photoPath);
  const path = photoPath && !isDirect ? photoPath : null;
  const signed = useQuery({
    queryKey: ["student-photo", path],
    enabled: !!path,
    staleTime: 45 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("student-photos").createSignedUrl(path!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const src = isDirect ? photoPath : signed.data;
  if (src) return <img src={src} alt={`${name} এর ছবি`} loading="lazy" className={cn("shrink-0 rounded-full border bg-card object-cover", className)} />;
  return (
    <div aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full border bg-accent text-primary", className)}>
      <User className={iconClass} />
    </div>
  );
}
