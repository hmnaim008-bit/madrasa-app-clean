import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, CalendarCheck, Landmark, HandHeart } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useStudents, useTransactions, useDepartments } from "@/hooks/use-school";
import { bn, fundBalance, taka, today, fundLabel, txTypeLabel } from "@/lib/madrasa";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ড্যাশবোর্ড | কওমি মাদ্রাসা ব্যবস্থাপনা" },
      { name: "description", content: "ছাত্র, হাজিরা ও ফান্ডের সারসংক্ষেপ" },
      { property: "og:title", content: "ড্যাশবোর্ড | কওমি মাদ্রাসা ব্যবস্থাপনা" },
      { property: "og:description", content: "ছাত্র, হাজিরা ও ফান্ডের সারসংক্ষেপ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell title="ড্যাশবোর্ড">
      <Dashboard />
    </AppShell>
  ),
});

function Dashboard() {
  const students = useStudents();
  const txs = useTransactions();
  const depts = useDepartments();
  const att = useQuery({
    queryKey: ["attendance", today()],
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("status").eq("date", today());
      if (error) throw error;
      return data;
    },
  });
  const total = students.data?.length ?? 0;
  const present = att.data?.filter((a) => a.status === "present").length ?? 0;
  const marked = att.data?.length ?? 0;
  const tx = txs.data ?? [];
  const cards = [
    { label: "মোট ছাত্র", value: bn(total), icon: Users, sub: "নিবন্ধিত ছাত্র" },
    { label: "আজকের হাজিরা", value: `${bn(present)} / ${bn(marked)}`, icon: CalendarCheck, sub: "উপস্থিত / হাজিরা নেওয়া" },
    { label: "সাধারণ ফান্ড", value: taka(fundBalance(tx, "general_fund")), icon: Landmark, sub: "বর্তমান ব্যালেন্স" },
    { label: "যাকাত ও লিল্লাহ ফান্ড", value: taka(fundBalance(tx, "zakat_lillah_fund")), icon: HandHeart, sub: "বর্তমান ব্যালেন্স" },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <c.icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{c.value}</p>
            <p className="text-xs text-muted-foreground">{c.sub}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="বিভাগভিত্তিক ছাত্র">
          <ul className="space-y-2">
            {(depts.data ?? []).map((d) => (
              <li key={d.id} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                <span>{d.name}</span>
                <span className="font-semibold">
                  {bn(students.data?.filter((s) => s.classes?.department_id === d.id).length ?? 0)} জন
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="সাম্প্রতিক লেনদেন">
          {tx.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              এখনো কোনো লেনদেন নেই। <Link to="/accounts" className="text-primary underline">হিসাব</Link> থেকে যোগ করুন।
            </p>
          ) : (
            <ul className="divide-y">
              {tx.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.purpose}</p>
                    <p className="text-xs text-muted-foreground">{bn(t.date)} · {fundLabel[t.fund_category]}</p>
                  </div>
                  <span className={"shrink-0 font-semibold " + (t.type === "income" ? "text-success" : "text-destructive")}>
                    {txTypeLabel[t.type]} {taka(Number(t.amount))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
