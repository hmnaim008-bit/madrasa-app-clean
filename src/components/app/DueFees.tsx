import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageCircle, HandCoins, MessageSquare, Phone } from "lucide-react";
import { Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useClasses, useDepartments, useSettings, useStudents, useTransactions } from "@/hooks/use-school";
import { BN_MONTHS, MADRASA_NAME, bn, dueStudents, taka, today, waPhone } from "@/lib/madrasa";

export function DueFees() {
  const qc = useQueryClient();
  const students = useStudents();
  const txs = useTransactions();
  const deps = useDepartments();
  const classes = useClasses();
  const settings = useSettings();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [dep, setDep] = useState("");
  const [cls, setCls] = useState("");
  const [collect, setCollect] = useState<{ id: string; name: string; amount: string; date: string; receipt: string } | null>(null);

  const monthLabel = `${BN_MONTHS[month - 1]} ${bn(year)}`;
  const due = useMemo(() => {
    const list = (students.data ?? []).filter((s) =>
      (!cls || s.class_id === cls) && (!dep || s.classes?.department_id === dep));
    return dueStudents(list, txs.data ?? [], month, year);
  }, [students.data, txs.data, month, year, dep, cls]);
  const total = due.reduce((s, x) => s + Number(x.monthly_fee), 0);

  const pay = useMutation({
    mutationFn: async () => {
      if (!collect) return;
      const { error } = await supabase.from("transactions").insert({
        date: collect.date, type: "income", fund_category: "general_fund",
        purpose: `মাসিক বেতন — ${monthLabel}`, student_id: collect.id, amount: Number(collect.amount),
        receipt_no: collect.receipt || null, fee_month: month, fee_year: year,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("বেতন আদায় সংরক্ষিত হয়েছে");
      setCollect(null);
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: () => toast.error("সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  const remind = (s: (typeof due)[number]) => {
    if (!s.guardian_phone) { toast.error("অভিভাবকের মোবাইল নম্বর নেই"); return; }
    const name = settings.data?.madrasa_name ?? MADRASA_NAME;
    const msg = `আসসালামু আলাইকুম, ${name}র পক্ষ থেকে জানানো যাচ্ছে যে, আপনার সন্তান ${s.name} (দাখেলা নং: ${bn(s.admission_no)})-এর ${monthLabel} মাসের নির্ধারিত বেতন ${bn(Number(s.monthly_fee))} টাকা বকেয়া রয়েছে। অনুগ্রহপূর্বক দ্রুত বেতন পরিশোধ করার জন্য অনুরোধ করা হলো। জাযাকাল্লাহু খাইরান।`;
    window.open(`https://wa.me/${waPhone(s.guardian_phone)}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  const sms = (s: (typeof due)[number]) => {
    if (!s.guardian_phone) { toast.error("অভিভাবকের মোবাইল নম্বর নেই"); return; }
    const name = settings.data?.madrasa_name ?? MADRASA_NAME;
    const msg = `আসসালামু আলাইকুম, ${name}র পক্ষ থেকে জানানো যাচ্ছে যে, আপনার সন্তান ${s.name} (দাখেলা নং: ${bn(s.admission_no)})-এর ${monthLabel} মাসের বেতন ${bn(Number(s.monthly_fee))} টাকা বকেয়া রয়েছে। অনুগ্রহপূর্বক দ্রুত পরিশোধ করুন।`;
    window.location.href = `sms:${s.guardian_phone.replace(/[^\d+]/g, "")}?body=${encodeURIComponent(msg)}`;
  };

  const years = [year - 1, year, year + 1].filter((y, i, a) => a.indexOf(y) === i);
  const classOpts = (classes.data ?? []).filter((c) => !dep || c.department_id === dep);

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="মাস" htmlFor="dm">
            <NativeSelect id="dm" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {BN_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </NativeSelect>
          </Field>
          <Field label="বছর" htmlFor="dy">
            <NativeSelect id="dy" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, ...years].filter((y, i, a) => a.indexOf(y) === i).sort().map((y) => <option key={y} value={y}>{bn(y)}</option>)}
            </NativeSelect>
          </Field>
          <Field label="বিভাগ" htmlFor="dd">
            <NativeSelect id="dd" value={dep} onChange={(e) => { setDep(e.target.value); setCls(""); }}>
              <option value="">সকল বিভাগ</option>
              {(deps.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </NativeSelect>
          </Field>
          <Field label="জামাত" htmlFor="dc">
            <NativeSelect id="dc" value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="">সকল জামাত</option>
              {classOpts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </NativeSelect>
          </Field>
        </div>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">মোট বকেয়া ছাত্র — {monthLabel}</p>
          <p className="mt-1 text-3xl font-bold text-destructive">{bn(due.length)} জন</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">মোট বকেয়া টাকা</p>
          <p className="mt-1 text-3xl font-bold text-destructive">{taka(total)}</p>
        </div>
      </div>
      <Panel title={`বকেয়া তালিকা — ${monthLabel}`}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>দাখেলা নং</TableHead><TableHead>ছাত্রের নাম</TableHead><TableHead>জামাত</TableHead>
                <TableHead>অভিভাবকের মোবাইল</TableHead><TableHead className="text-right">বকেয়া পরিমাণ</TableHead><TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {due.length === 0 && (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  {students.isLoading || txs.isLoading ? "লোড হচ্ছে…" : "এই মাসে কোনো বকেয়া নেই"}
                </TableCell></TableRow>
              )}
              {due.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{bn(s.admission_no)}</TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.classes?.name}</TableCell>
                  <TableCell>{s.guardian_phone ? bn(s.guardian_phone) : "—"}</TableCell>
                  <TableCell className="text-right font-semibold text-destructive">{taka(Number(s.monthly_fee))}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" className="whitespace-nowrap"
                        onClick={() => setCollect({ id: s.id, name: s.name, amount: String(s.monthly_fee), date: today(), receipt: "" })}>
                        <HandCoins className="h-4 w-4" />বেতন আদায়
                      </Button>
                      <Button size="sm" variant="outline" className="whitespace-nowrap border-success text-success" onClick={() => remind(s)}>
                        <MessageCircle className="h-4 w-4" />হোয়াটসঅ্যাপ রিমাইন্ডার
                      </Button>
                      <Button size="sm" className="whitespace-nowrap bg-indigo-600 text-white hover:bg-indigo-700" onClick={() => sms(s)}>
                        <MessageSquare className="h-4 w-4" />SMS পাঠান
                      </Button>
                      {s.guardian_phone ? (
                        <Button size="sm" variant="outline" className="whitespace-nowrap" asChild>
                          <a href={`tel:${s.guardian_phone.replace(/[^\d+]/g, "")}`}><Phone className="h-4 w-4" />কল</a>
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="whitespace-nowrap" disabled><Phone className="h-4 w-4" />কল</Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Dialog open={!!collect} onOpenChange={(o) => !o && setCollect(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>বেতন আদায় — {collect?.name} ({monthLabel})</DialogTitle></DialogHeader>
          {collect && (
            <form id="collect-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
              <p className="text-sm text-muted-foreground">সাধারণ ফান্ডে জমা হবে</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="টাকার পরিমাণ *" htmlFor="ca"><Input id="ca" type="number" min="0.01" step="0.01" required value={collect.amount} onChange={(e) => setCollect({ ...collect, amount: e.target.value })} /></Field>
                <Field label="তারিখ" htmlFor="cd"><Input id="cd" type="date" required value={collect.date} onChange={(e) => setCollect({ ...collect, date: e.target.value })} /></Field>
              </div>
              <Field label="রসিদ নম্বর" htmlFor="cr"><Input id="cr" value={collect.receipt} onChange={(e) => setCollect({ ...collect, receipt: e.target.value })} /></Field>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCollect(null)}>বাতিল</Button>
            <Button type="submit" form="collect-form" disabled={pay.isPending} aria-busy={pay.isPending}>
              {pay.isPending ? "বেতন সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
