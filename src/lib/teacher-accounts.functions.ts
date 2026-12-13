import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({ teacherId: z.string().uuid(), email: z.string().email().max(254) });

/** Link a teacher's already-registered, email-confirmed account to their staff profile. */
export const linkTeacherAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: adminRole, error: roleError } = await context.supabase
      .from("user_roles").select("id").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
    if (roleError) throw new Error("ACCESS_CHECK_FAILED");
    if (!adminRole) throw new Error("ADMIN_REQUIRED");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: teacher, error: teacherError } = await supabaseAdmin
      .from("teachers").select("id, user_id").eq("id", data.teacherId).single();
    if (teacherError || !teacher) throw new Error("TEACHER_NOT_FOUND");
    if (teacher.user_id) throw new Error("ACCOUNT_ALREADY_LINKED");

    const email = data.email.trim().toLowerCase();
    const { data: usersData, error: usersError } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersError) throw new Error("ACCOUNT_LOOKUP_FAILED");
    const account = usersData.users.find((user) => user.email?.toLowerCase() === email);
    if (!account) throw new Error("ACCOUNT_NOT_FOUND");

    const { data: existingRoles, error: existingError } = await supabaseAdmin
      .from("user_roles").select("role").eq("user_id", account.id);
    if (existingError) throw new Error("ACCOUNT_LOOKUP_FAILED");
    if (existingRoles.some((row) => row.role === "admin")) throw new Error("ADMIN_ACCOUNT_NOT_ALLOWED");

    const hasTeacherRole = existingRoles.some((row) => row.role === "teacher");
    if (!hasTeacherRole) {
      const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: account.id, role: "teacher" });
      if (error) throw new Error("ACCOUNT_LINK_FAILED");
    }
    const { error: updateError } = await supabaseAdmin.from("teachers").update({ user_id: account.id }).eq("id", teacher.id).is("user_id", null);
    if (updateError) {
      if (!hasTeacherRole) await supabaseAdmin.from("user_roles").delete().eq("user_id", account.id).eq("role", "teacher");
      throw new Error("ACCOUNT_LINK_FAILED");
    }
    return { ok: true as const };
  });
