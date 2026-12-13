import type { ReactNode } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Users, CalendarCheck, BookOpen, Wallet, LogOut, Settings, GraduationCap, UserRound } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useAccess } from "@/hooks/use-access";
import { supabase } from "@/integrations/supabase/client";
import { AuthScreen } from "./AuthScreen";
import { MADRASA_NAME } from "@/lib/madrasa";
import { useSettings } from "@/hooks/use-school";
import { Logo } from "./Logo";

const items = [
  { title: "ড্যাশবোর্ড", url: "/", icon: LayoutDashboard, admin: false },
  { title: "ছাত্র ভর্তি ও তালিকা", url: "/students", icon: Users, admin: true },
  { title: "দৈনিক হাজিরা", url: "/attendance", icon: CalendarCheck, admin: false },
  { title: "হিফজ ও নূরানী সবক", url: "/sabak", icon: BookOpen, admin: false },
  { title: "হিসাব ও ফান্ড", url: "/accounts", icon: Wallet, admin: true },
  { title: "উস্তাদ ও স্টাফ", url: "/teachers", icon: UserRound, admin: true },
  { title: "পরীক্ষার ফলাফল", url: "/results", icon: GraduationCap, admin: false },
  { title: "মাদ্রাসা সেটিংস", url: "/settings", icon: Settings, admin: true },
] as const;

export function AppShell({ title, children, adminOnly = false }: { title: string; children: ReactNode; adminOnly?: boolean }) {
  const { session, loading } = useAuth();
  const settings = useSettings();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const access = useAccess(session?.user.id);
  const qc = useQueryClient();
  const router = useRouter();

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: "/", replace: true });
  };

  if (loading || (session && access.isPending))
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">লোড হচ্ছে…</div>;
  if (!session) return <AuthScreen />;

  if (access.isError) return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 text-center shadow-sm">
        <p className="text-destructive">অনুমতি যাচাই করা যায়নি</p>
        <Button variant="outline" onClick={() => access.refetch()}>আবার চেষ্টা করুন</Button>
        <Button variant="ghost" onClick={signOut}>লগআউট</Button>
      </div>
    </div>
  );

  const role = access.data?.role ?? null;
  if (!role || (role === "teacher" && !access.data?.teacherId)) return (
    <div className="islamic-pattern flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 text-center shadow-sm">
        <Logo src={settings.data?.logo_url} className="mx-auto mb-4 h-16 w-16" />
        <h1 className="text-lg font-semibold">অ্যাকাউন্ট অনুমোদনের অপেক্ষায়</h1>
        <p className="mt-2 text-sm text-muted-foreground">প্রশাসক আপনার অ্যাকাউন্টটি উস্তাদের প্রোফাইলের সাথে যুক্ত করলে প্যানেল খুলবে।</p>
        <Button className="mt-5" variant="outline" onClick={signOut}>লগআউট</Button>
      </div>
    </div>
  );

  if (adminOnly && role !== "admin") return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="rounded-2xl border bg-card p-6 text-center shadow-sm">
        <p className="font-medium text-destructive">এই পৃষ্ঠায় আপনার অনুমতি নেই</p>
        <Link to="/" className="mt-3 inline-block text-sm text-primary underline">ড্যাশবোর্ডে ফিরুন</Link>
      </div>
    </div>
  );

  const visibleItems = items.filter((item) => role === "admin" || !item.admin);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <div className="flex items-center gap-2 px-1 py-2">
              <Logo src={settings.data?.logo_url} />
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-bold">{settings.data?.madrasa_name ?? MADRASA_NAME}</p>
                <p className="text-xs opacity-70">{role === "teacher" ? "উস্তাদ প্যানেল" : "কওমি মাদ্রাসা ব্যবস্থাপনা"}</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>মেনু</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((i) => (
                    <SidebarMenuItem key={i.url}>
                      <SidebarMenuButton asChild isActive={path === i.url} tooltip={i.title}>
                        <Link to={i.url}>
                          <i.icon className="h-4 w-4" />
                          <span>{i.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={signOut} tooltip="লগআউট">
                  <LogOut className="h-4 w-4" />
                  <span>লগআউট</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background/95 px-4">
            <SidebarTrigger />
            <h1 className="truncate text-lg font-semibold text-foreground">{title}</h1>
          </header>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={"rounded-2xl border bg-card p-4 shadow-sm md:p-5 " + className}>
      {title && <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>}
      {children}
    </section>
  );
}
