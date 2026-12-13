import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Pencil, Printer, X } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { PrintSheet } from "@/components/app/PrintSheet";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/hooks/use-school";
import { BN_MONTHS, DESIGNATIONS, PAYMENT_METHODS, MADRASA_NAME, attendanceLabel, bn, taka, today } from "@/lib/madrasa";

export const Route = createFileRoute("/teachers")({
  head: () => ({ meta: [{ title: "উস্তাদ ও স্টাফ | সাটুরিয়া মডেল মাদ্রাসা" }, { name: "description", content: "উস্তাদদের তালিকা, হাজিরা ও মাসিক হাদিয়া" }, { property: "og:title", content: "উস্তাদ ও স্টাফ | সাটুরিয়া মডেল মাদ্রাসা" }, { property: "og:description", content: "উস্তাদদের তালিকা, হাজিরা ও মাসিক হাদিয়া" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <AppShell title="উস্তাদ ও স্টাফ">
      <TeachersPage />
    </AppShell>
  ),
});

type Teacher = { id: string; name: string; designation: string; phone: string | null; joining_date: string | null; monthly_salary: number; status: string; payment_method: string | null; account_number: string | null };

function useTeachers() {
  return useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teachers").select("*").order("created_at");
      if (error) throw error;
      return data as Teacher[];
    },
  });
}

function TeachersPage() {
  const [tab, setTab] = useState<"list" | "att" | "salary">("list");
  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap rounded-lg border bg-card p-1" role="tablist">
        {([["list", "উস্তাদদের তালিকা"], ["att", "দৈনিক হাজিরা"], ["salary", "মাসিক হাদিয়া / বেতন"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={"rounded-md px-4 py-2 text-sm font-medium " + (tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      {tab === "list" ? <ListTab /> : tab === "att" ? <AttendanceTab /> : <SalaryTab />}
    </div>
  );
}

const empty = { name: "", designation: DESIGNATIONS[0] as string, phone: "", joining_date: today(), monthly_salary: "", payment_method: PAYMENT_METHODS[0] as string, account_number: "" };

function ListTab() {
  const qc = useQueryClient();
  const teachers = useTeachers();
  const [form, setForm] = useState(empty);
  const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const refresh = () => qc.invalidateQueries({ queryKey: ["teachers"] });

  const add = useMutation({
    mutationFn: async () => {
      const row = {
        name: form.name.trim(), designation: form.designation, phone: form.phone || null,
        joining_date: form.joining_date || null, monthly_salary: Number(form.monthly_salary || 0),
        payment_method: form.payment_method || null, account_number: form.account_number.trim() || null,
      };
      const { error } = editingId
        ? await supabase.from("teachers").update(row).eq("id", editingId)
        : await supabase.from("teachers").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(editingId ? "তথ্য হালনাগাদ হয়েছে" : "উস্তাদ যোগ করা হয়েছে"); setForm(empty); setEditingId(null); refresh(); },
    onError: () => toast.error("সংরক্ষণ ব্যর্থ হয়েছে"),
  });
  const update = useMutation({
    mutationFn: async (p: { id: string; patch: { monthly_salary?: number; status?: string } }) => {
      const { error } = await supabase.from("teachers").update(p.patch).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("হালনাগাদ হয়েছে"); setEdit(null); refresh(); },
    onError: () => toast.error("হালনাগাদ ব্যর্থ হয়েছে"),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Panel title={editingId ? "উস্তাদের তথ্য সম্পাদনা" : "নতুন উস্তাদ / স্টাফ"}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="নাম *" htmlFor="tn"><Input id="tn" required value={form.name} onChange={set("name")} /></Field>
          <Field label="পদবি *" htmlFor="td">
            <NativeSelect id="td" value={form.designation} onChange={set("designation")}>{DESIGNATIONS.map((d) => <option key={d}>{d}</option>)}</NativeSelect>
          </Field>
          <Field label="মোবাইল" htmlFor="tp"><Input id="tp" type="tel" value={form.phone} onChange={set("phone")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="যোগদানের তারিখ" htmlFor="tj"><Input id="tj" type="date" value={form.joining_date} onChange={set("joining_date")} /></Field>
            <Field label="মাসিক হাদিয়া (৳)" htmlFor="ts"><Input id="ts" type="number" min="0" value={form.monthly_salary} onChange={set("monthly_salary")} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="পেমেন্ট মাধ্যম" htmlFor="tpm">
              <NativeSelect id="tpm" value={form.payment_method} onChange={set("payment_method")}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</NativeSelect>
            </Field>
            <Field label="অ্যাকাউন্ট / বিকাশ নম্বর" htmlFor="tan"><Input id="tan" value={form.account_number} onChange={set("account_number")} /></Field>
          </div>
          <Button type="submit" className="w-full" disabled={add.isPending} aria-busy={add.isPending}>
            {add.isPending ? "উস্তাদের তথ্য সংরক্ষণ হচ্ছে…" : editingId ? "হালনাগাদ করুন" : "যোগ করুন"}
          </Button>
          {editingId && <Button type="button" variant="outline" className="w-full" onClick={() => { setEditingId(null); setForm(empty); }}>বাতিল</Button>}
        </form>
      </Panel>
      <Panel title={`উস্তাদদের তালিকা (${bn(teachers.data?.length ?? 0)} জন)`}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>নাম</TableHead><TableHead>পদবি</TableHead><TableHead>মোবাইল</TableHead><TableHead>যোগদান</TableHead>
              <TableHead>পেমেন্ট মাধ্যম</TableHead><TableHead>মাসিক হাদিয়া</TableHead><TableHead>অবস্থা</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>
              {(teachers.data ?? []).length === 0 && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">কোনো উস্তাদ যোগ করা হয়নি</TableCell></TableRow>}
              {(teachers.data ?? []).map((t) => (
                <TableRow key={t.id} className={t.status === "inactive" ? "opacity-60" : ""}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>{t.designation}</TableCell>
                  <TableCell>{t.phone ? bn(t.phone) : ""}</TableCell>
                  <TableCell className="whitespace-nowrap">{t.joining_date ? bn(t.joining_date) : ""}</TableCell>
                  <TableCell className="whitespace-nowrap">{t.payment_method ?? ""}{t.account_number && <span className="block text-xs text-muted-foreground">{bn(t.account_number)}</span>}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {edit?.id === t.id ? (
                      <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); update.mutate({ id: t.id, patch: { monthly_salary: Number(edit.v || 0) } }); }}>
                        <Input type="number" min="0" className="h-8 w-24" autoFocus aria-label="নতুন মাসিক হাদিয়া" value={edit.v} onChange={(e) => setEdit({ id: t.id, v: e.target.value })} />
                        <Button type="submit" size="icon" variant="ghost" aria-label="সংরক্ষণ"><Check className="h-4 w-4 text-success" /></Button>
                        <Button type="button" size="icon" variant="ghost" aria-label="বাতিল" onClick={() => setEdit(null)}><X className="h-4 w-4" /></Button>
                      </form>
                    ) : (
                      <span className="inline-flex items-center gap-1">{taka(Number(t.monthly_salary))}
                        <Button size="icon" variant="ghost" aria-label="হাদিয়া সম্পাদনা" onClick={() => setEdit({ id: t.id, v: String(t.monthly_salary) })}><Pencil className="h-3.5 w-3.5" /></Button>
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <NativeSelect aria-label="অবস্থা" className="h-8 w-28" value={t.status} onChange={(e) => update.mutate({ id: t.id, patch: { status: e.target.value } })}>
                      <option value="active">সক্রিয়</option><option value="inactive">নিষ্ক্রিয়</option>
                    </NativeSelect>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(t.id); setForm({
                      name: t.name, designation: t.designation, phone: t.phone ?? "", joining_date: t.joining_date ?? "",
                      monthly_salary: String(t.monthly_salary), payment_method: t.payment_method ?? PAYMENT_METHODS[0], account_number: t.account_number ?? "",
                    }); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil className="h-3.5 w-3.5" />সম্পাদনা</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}

const statuses = ["present", "absent", "leave"] as const;

function AttendanceTab() {
  const qc = useQueryClient();
  const teachers = useTeachers();
  const [date, setDate] = useState(today());
  const [marks, setMarks] = useState<Record<string, string>>({});
  const active = (teachers.data ?? []).filter((t) => t.status === "active");
  const existing = useQuery({
    queryKey: ["teacher_attendance", date],
    queryFn: async () => {
      const { data, error } = await supabase.from("teacher_attendance").select("teacher_id, status").eq("date", date);
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    setMarks(Object.fromEntries((existing.data ?? []).map((r) => [r.teacher_id, r.status])));
  }, [existing.data]);

  const save = useMutation({
    mutationFn: async () => {
      const rows = active.filter((t) => marks[t.id]).map((t) => ({ teacher_id: t.id, date, status: marks[t.id]! }));
      if (rows.length === 0) throw new Error("EMPTY");
      const { error } = await supabase.from("teacher_attendance").upsert(rows, { onConflict: "teacher_id,date" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("হাজিরা সংরক্ষিত হয়েছে"); qc.invalidateQueries({ queryKey: ["teacher_attendance"] }); },
    onError: (e: Error) => toast.error(e.message === "EMPTY" ? "কোনো হাজিরা দেওয়া হয়নি" : "সংরক্ষণ ব্যর্থ হয়েছে"),
  });
  const color = { present: "border-success bg-success text-primary-foreground", absent: "border-destructive bg-destructive text-destructive-foreground", leave: "border-amber-500 bg-amber-500 text-white" } as const;

  return (
    <Panel title="উস্তাদদের দৈনিক হাজিরা">
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="তারিখ" htmlFor="ad"><Input id="ad" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Button variant="outline" onClick={() => setMarks(Object.fromEntries(active.map((t) => [t.id, "present"])))}>সবাই উপস্থিত</Button>
      </div>
      <div className="divide-y rounded-md border">
        {active.length === 0 && <p className="py-8 text-center text-muted-foreground">কোনো সক্রিয় উস্তাদ নেই</p>}
        {active.map((t) => (
          <div key={t.id} className="grid grid-cols-1 items-center gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0"><p className="truncate font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.designation}</p></div>
            <div className="flex gap-1" role="radiogroup" aria-label={`${t.name} এর হাজিরা`}>
              {statuses.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={marks[t.id] === s} onClick={() => setMarks({ ...marks, [t.id]: s })}
                  className={"rounded-md border px-3 py-1.5 text-sm " + (marks[t.id] === s ? color[s] : "bg-background")}>{attendanceLabel[s]}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {active.length > 0 && <Button className="mt-4" disabled={save.isPending || existing.isPending || existing.isError} aria-busy={save.isPending} onClick={() => save.mutate()}>
        {save.isPending ? "হাজিরা সংরক্ষণ হচ্ছে…" : existing.isPending ? "আগের হাজিরা লোড হচ্ছে…" : "হাজিরা সংরক্ষণ করুন"}
      </Button>}
    </Panel>
  );
}

type Salary = { id: string; teacher_id: string; month: number; year: number; amount: number; payment_date: string | null; status: string };

function SalaryTab() {
  const qc = useQueryClient();
  const teachers = useTeachers();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [slip, setSlip] = useState<{ t: Teacher; s: Salary } | null>(null);
  const salaries = useQuery({
    queryKey: ["teacher_salaries", month, year],
    queryFn: async () => {
      const { data, error } = await supabase.from("teacher_salaries").select("*").eq("month", month).eq("year", year);
      if (error) throw error;
      return data as Salary[];
    },
  });
  const paid = new Map((salaries.data ?? []).filter((s) => s.status === "paid").map((s) => [s.teacher_id, s]));
  const list = (teachers.data ?? []).filter((t) => t.status === "active" || paid.has(t.id));
  const period = `${BN_MONTHS[month - 1]} ${bn(year)}`;

  const pay = useMutation({
    mutationFn: async (t: Teacher) => {
      const { error } = await supabase.rpc("pay_teacher_salary", {
        _teacher_id: t.id, _month: month, _year: year, _amount: Number(t.monthly_salary), _date: today(),
        _purpose: `উস্তাদের হাদিয়া — ${t.name} (${period})`,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("হাদিয়া প্রদান করা হয়েছে ও সাধারণ ফান্ডে ব্যয় হিসেবে লেখা হয়েছে");
      qc.invalidateQueries({ queryKey: ["teacher_salaries"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(
      e.message.includes("INSUFFICIENT_FUND") ? "সাধারণ ফান্ডে পর্যাপ্ত ব্যালেন্স নেই"
        : e.message.includes("ALREADY_PAID") ? "এই মাসের হাদিয়া আগেই দেওয়া হয়েছে" : "প্রদান ব্যর্থ হয়েছে"),
  });
  const totalPaid = [...paid.values()].reduce((a, s) => a + Number(s.amount), 0);
  const totalDue = list.filter((t) => !paid.has(t.id)).reduce((a, t) => a + Number(t.monthly_salary), 0);

  return (
    <Panel title="মাসিক হাদিয়া / বেতন">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Field label="মাস" htmlFor="sm"><NativeSelect id="sm" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{BN_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</NativeSelect></Field>
        <Field label="বছর" htmlFor="sy"><Input id="sy" type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(Number(e.target.value))} /></Field>
      </div>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-success/15 px-3 py-1 text-success">প্রদত্ত: <b>{taka(totalPaid)}</b></span>
        <span className="rounded-full bg-destructive/15 px-3 py-1 text-destructive">বাকি: <b>{taka(totalDue)}</b></span>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader><TableRow><TableHead>নাম</TableHead><TableHead>পদবি</TableHead><TableHead>পেমেন্ট মাধ্যম / অ্যাকাউন্ট</TableHead><TableHead className="text-right">হাদিয়া</TableHead><TableHead>অবস্থা</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {list.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">কোনো উস্তাদ নেই</TableCell></TableRow>}
            {list.map((t) => {
              const s = paid.get(t.id);
              return (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>{t.designation}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {t.payment_method ? <span className="font-medium">{t.payment_method}</span> : <span className="text-muted-foreground">—</span>}
                    {t.account_number && <span className="block font-mono text-sm">{bn(t.account_number)}</span>}
                  </TableCell>
                  <TableCell className="text-right">{taka(Number(s ? s.amount : t.monthly_salary))}</TableCell>
                  <TableCell>{s ? <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">পরিশোধিত ({bn(s.payment_date ?? "")})</span> : <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">অপরিশোধিত</span>}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {s ? (
                      <Button size="sm" variant="outline" onClick={() => setSlip({ t, s })}><Printer className="h-4 w-4" />বেতন রসিদ</Button>
                    ) : (
                      <Button size="sm" disabled={pay.isPending || Number(t.monthly_salary) <= 0} aria-busy={pay.isPending && pay.variables?.id === t.id}
                        onClick={() => confirm(`${t.name} কে ${taka(Number(t.monthly_salary))} হাদিয়া প্রদান করবেন?`) && pay.mutate(t)}>
                        {pay.isPending && pay.variables?.id === t.id ? "হাদিয়া প্রদান হচ্ছে…" : "হাদিয়া প্রদান"}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {slip && (
        <PrintSheet title="বেতন রসিদ" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setSlip(null)}>
          <PaySlip t={slip.t} s={slip.s} period={period} />
        </PrintSheet>
      )}
    </Panel>
  );
}

function PaySlip({ t, s, period }: { t: Teacher; s: Salary; period: string }) {
  const st = useSettings().data;
  const row = (k: string, v: string) => (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] border-b border-dashed border-gray-300 py-2"><span className="text-gray-600">{k}</span><span className="font-medium">{v}</span></div>
  );
  return (
    <div className="mx-auto max-w-2xl rounded-lg border-[6px] border-double border-emerald-700 bg-white p-6 text-gray-900 sm:p-8">
      <div className="border-b-2 border-emerald-700 pb-4 text-center">
        <div className="flex items-center justify-center gap-3">
          <Logo src={st?.logo_url} className="h-14 w-14" iconClass="h-7 w-7" />
          <h1 className="text-3xl font-bold text-emerald-800">{st?.madrasa_name ?? MADRASA_NAME}</h1>
        </div>
        {st?.address && <p className="mt-1 text-sm text-gray-600">{st.address}</p>}
        <p className="mt-2 inline-block rounded-full bg-emerald-700 px-4 py-1 text-sm text-white">বেতন রসিদ (হাদিয়া)</p>
      </div>
      <div className="mt-4 flex justify-between text-sm">
        <span>মাস: <b>{period}</b></span>
        <span>প্রদানের তারিখ: <b>{bn(s.payment_date ?? "")}</b></span>
      </div>
      <div className="mt-4">
        {row("নাম", t.name)}
        {row("পদবি", t.designation)}
        {t.phone && row("মোবাইল", bn(t.phone))}
        {row("পেমেন্ট মাধ্যম", t.payment_method || "—")}
        {row("অ্যাকাউন্ট / বিকাশ নম্বর", t.account_number ? bn(t.account_number) : "—")}
        {row("ফান্ড", "সাধারণ ফান্ড")}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-md bg-emerald-50 px-4 py-3">
        <span className="font-semibold">প্রদত্ত হাদিয়া</span>
        <span className="text-2xl font-bold text-emerald-800">{taka(Number(s.amount))}</span>
      </div>
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-gray-700 pt-1">গ্রহীতার স্বাক্ষর</div>
        <div className="border-t border-gray-700 pt-1">মুহতামিম/হিসাবরক্ষক</div>
      </div>
    </div>
  );
}
