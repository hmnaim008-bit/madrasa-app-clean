import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppAccess = { role: "admin" | "teacher" | null; teacherId: string | null };

export function useAccess(userId: string | undefined) {
  return useQuery<AppAccess>({
    queryKey: ["app-access", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data: roles, error } = await supabase.from("user_roles").select("role").eq("user_id", userId!);
      if (error) throw error;
      const role = roles.some((r) => r.role === "admin") ? "admin" : roles.some((r) => r.role === "teacher") ? "teacher" : null;
      if (role !== "teacher") return { role, teacherId: null };
      const { data: teacher, error: teacherError } = await supabase.from("teachers").select("id").eq("user_id", userId!).eq("status", "active").maybeSingle();
      if (teacherError) throw teacherError;
      return { role, teacherId: teacher?.id ?? null };
    },
  });
}
