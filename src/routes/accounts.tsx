import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { PrintSheet } from "@/components/app/PrintSheet";
import { Receipt, type ReceiptTx } from "@/components/app/Receipt";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DueFees } from "@/components/app/DueFees";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useStudents, useTransactions } from "@/hooks/use-school";
import { bn, fundBalance, fundLabel, taka, today, txTypeLabel } from "@/lib/madrasa";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "হিসাব ও ফান্ড ম্যানেজমেন্ট | কওমি মাদ্রাসা" },
      { name: "description", content: "সাধারণ ও যাকাত-লিল্লাহ ফান্ডের আয়-ব্যয়" },
      { property: "og:title", content: "হিসাব ও ফান্ড ম্যানেজমেন্ট | কওমি মাদ্রাসা" },
      { property: "og:description", content: "সাধারণ ও যাকাত-লিল্লাহ ফান্ডের আয়-ব্যয়" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell title="হিসাব ও ফান্ড ম্যানেজমেন্ট">
      <Tabs defaultValue="ledger">
        <TabsList className="mb-4">
          <TabsTrigger value="ledger">আয়-ব্যয় ও লেজার</TabsTrigger>
          <TabsTrigger value="due">বকেয়া বেতন ও রিমাইন্ডার</TabsTrigger>
        </TabsList>
        <TabsContent value="ledger"><AccountsPage /></TabsContent>
        <TabsContent value="due"><DueFees /></TabsContent>
      </Tabs>
    </AppShell>
  ),
});

const empty = { date: today(), type: "income", fund_category: "general_fund", purpose: "", student_id: "", amount: "", receipt_no: "" };
const funds = ["general_fund", "zakat_lillah_fund"] as const;

function AccountsPage() {
  const qc = useQueryClient();
  const txs = useTransactions();
  const students = useStudents();
  const [form, setForm] = useState(empty);
  const [fund, setFund] = useState<string>("general_fund");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [receipt, setReceipt] = useState<ReceiptTx | null>(null);
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const all = txs.data ?? [];

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("transactions").insert({
        date: form.date, type: form.type, fund_category: form.fund_category, purpose: form.purpose.trim(),
        student_id: form.student_id || null, amount: Number(form.amount), receipt_no: form.receipt_no || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("লেনদেন সংরক্ষিত হয়েছে");
      setForm({ ...empty, date: form.date, fund_category: form.fund_category, type: form.type });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) =>
      toast.error(e.message.includes("INSUFFICIENT_FUND") ? `${fundLabel[form.fund_category]}-এ পর্যাপ্ত ব্যালেন্স নেই` : "সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  // Ledger for one fund only, oldest first with running balance
  const ledgerAll = all.filter((t) => t.fund_category === fund).slice().reverse();
  let running = 0;
  const ledger = ledgerAll.map((t) => {
    running += t.type === "income" ? Number(t.amount) : -Number(t.amount);
    return { ...t, balance: running };
  }).filter((t) => (!from || t.date >= from) && (!to || t.date <= to)).reverse();
  const inc = ledger.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const exp = ledger.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {funds.map((f) => (
          <div key={f} className={"rounded-xl border p-5 shadow-sm " + (f === "general_fund" ? "bg-primary text-primary-foreground" : "bg-sidebar text-sidebar-foreground")}>
            <p className="text-sm opacity-80">{fundLabel[f]} — বর্তমান ব্যালেন্স</p>
            <p className="mt-1 text-3xl font-bold">{taka(fundBalance(all, f))}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Panel title="আয় / ব্যয় এন্ট্রি">
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="ধরন">
              {(["income", "expense"] as const).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={form.type === t} onClick={() => setForm({ ...form, type: t })}
                  className={"rounded-md border py-2 text-sm font-medium " + (form.type === t ? (t === "income" ? "border-success bg-success text-primary-foreground" : "border-destructive bg-destructive text-destructive-foreground") : "bg-background")}>
                  {txTypeLabel[t]}
                </button>
              ))}
            </div>
            <Field label="ফান্ড *" htmlFor="fund">
              <NativeSelect id="fund" value={form.fund_category} onChange={set("fund_category")}>
                {funds.map((f) => <option key={f} value={f}>{fundLabel[f]}</option>)}
              </NativeSelect>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="তারিখ" htmlFor="d"><Input id="d" type="date" required value={form.date} onChange={set("date")} /></Field>
              <Field label="টাকার পরিমাণ *" htmlFor="amt"><Input id="amt" type="number" min="0.01" step="0.01" required value={form.amount} onChange={set("amount")} /></Field>
            </div>
            <Field label="খাত / উদ্দেশ্য *" htmlFor="pp"><Input id="pp" required placeholder="যেমন: মাসিক বেতন, বাজার খরচ" value={form.purpose} onChange={set("purpose")} /></Field>
            <Field label="ছাত্র (ঐচ্ছিক)" htmlFor="st">
              <NativeSelect id="st" value={form.student_id} onChange={set("student_id")}>
                <option value="">—</option>
                {(students.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} ({bn(s.admission_no)})</option>)}
              </NativeSelect>
            </Field>
            <Field label="রসিদ নম্বর" htmlFor="rc"><Input id="rc" value={form.receipt_no} onChange={set("receipt_no")} /></Field>
            <Button type="submit" className="w-full" disabled={add.isPending} aria-busy={add.isPending}>
              {add.isPending ? "লেনদেন সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
            </Button>
          </form>
        </Panel>
        <Panel title="লেজার রিপোর্ট">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <NativeSelect aria-label="লেজার ফান্ড" value={fund} onChange={(e) => setFund(e.target.value)}>
              {funds.map((f) => <option key={f} value={f}>{fundLabel[f]}</option>)}
            </NativeSelect>
            <Input type="date" aria-label="শুরুর তারিখ" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" aria-label="শেষ তারিখ" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-success/15 px-3 py-1 text-success">মোট আয়: <b>{taka(inc)}</b></span>
            <span className="rounded-full bg-destructive/15 px-3 py-1 text-destructive">মোট ব্যয়: <b>{taka(exp)}</b></span>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>তারিখ</TableHead><TableHead>রসিদ</TableHead><TableHead>খাত</TableHead><TableHead>ছাত্র</TableHead>
                  <TableHead className="text-right">আয়</TableHead><TableHead className="text-right">ব্যয়</TableHead><TableHead className="text-right">ব্যালেন্স</TableHead><TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">কোনো লেনদেন নেই</TableCell></TableRow>
                )}
                {ledger.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap">{bn(t.date)}</TableCell>
                    <TableCell>{t.receipt_no ? bn(t.receipt_no) : ""}</TableCell>
                    <TableCell className="font-medium">{t.purpose}</TableCell>
                    <TableCell>{t.students?.name}</TableCell>
                    <TableCell className="text-right text-success">{t.type === "income" ? taka(Number(t.amount)) : ""}</TableCell>
                    <TableCell className="text-right text-destructive">{t.type === "expense" ? taka(Number(t.amount)) : ""}</TableCell>
                    <TableCell className="text-right font-semibold">{taka(t.balance)}</TableCell>
                    <TableCell>
                      {t.type === "income" && (
                        <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => setReceipt(t)}>
                          <Printer className="h-4 w-4" />রসিদ প্রিন্ট
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>
      {receipt && (
        <PrintSheet title="রসিদ" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setReceipt(null)}>
          <Receipt tx={receipt} />
        </PrintSheet>
      )}
    </div>
  );
}
