import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Plus, Printer, X } from "lucide-react";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { PrintSheet } from "@/components/app/PrintSheet";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useClasses, useDepartments, useSettings, useStudents } from "@/hooks/use-school";
import { EXAMS, MADRASA_NAME, SUBJECTS, bn, bnOrdinal, meritList, qawmiGrade, type MeritRow } from "@/lib/madrasa";

export const Route = createFileRoute("/results")({
  head: () => ({ meta: [{ title: "পরীক্ষার ফলাফল | সাটুরিয়া মডেল মাদ্রাসা" }, { name: "description", content: "নম্বর ইনপুট, মেধা তালিকা ও মার্কশিট" }, { property: "og:title", content: "পরীক্ষার ফলাফল | সাটুরিয়া মডেল মাদ্রাসা" }, { property: "og:description", content: "নম্বর ইনপুট, মেধা তালিকা ও মার্কশিট" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <AppShell title="পরীক্ষার ফলাফল">
      <ResultsPage />
    </AppShell>
  ),
});

type Result = { id: string; student_id: string; exam_name: string; subject: string; marks: number };
const fmt = (n: number) => bn(Number(n.toFixed(2)));

function useResults(exam: string) {
  return useQuery({
    queryKey: ["exam_results", exam],
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_results").select("*").eq("exam_name", exam);
      if (error) throw error;
      return data as Result[];
    },
  });
}

function ClassSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const depts = useDepartments();
  const classes = useClasses();
  return (
    <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">নির্বাচন করুন</option>
      {(depts.data ?? []).map((d) => (
        <optgroup key={d.id} label={d.name}>
          {(classes.data ?? []).filter((c) => c.department_id === d.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </optgroup>
      ))}
    </NativeSelect>
  );
}

function ResultsPage() {
  const [tab, setTab] = useState<"entry" | "merit">("entry");
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border bg-card p-1" role="tablist">
        {([["entry", "নম্বর ইনপুট"], ["merit", "ক্লাসভিত্তিক মেধা তালিকা"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={"rounded-md px-4 py-2 text-sm font-medium " + (tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      {tab === "entry" ? <MarksEntry /> : <MeritTab />}
    </div>
  );
}

function useClassSubjects(cls: string) {
  return useQuery({
    queryKey: ["class_subjects", cls],
    enabled: !!cls,
    queryFn: async () => {
      const { data, error } = await supabase.from("class_subjects").select("*").eq("class_id", cls).order("sort_order").order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

function MarksEntry() {
  const qc = useQueryClient();
  const students = useStudents();
  const [exam, setExam] = useState<string>(EXAMS[0]);
  const [cls, setCls] = useState("");
  const [newSub, setNewSub] = useState("");
  const results = useResults(exam);
  const subjectsQ = useClassSubjects(cls);
  const subjects = (subjectsQ.data ?? []).map((s) => s.subject);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const list = (students.data ?? []).filter((s) => s.class_id === cls);
  const key = (sid: string, sub: string) => sid + "|" + sub;

  useEffect(() => {
    const m: Record<string, string> = {};
    for (const r of results.data ?? []) m[key(r.student_id, r.subject)] = String(r.marks);
    setMarks(m);
  }, [results.data, cls]);

  const addSubject = useMutation({
    mutationFn: async (subject: string) => {
      const { error } = await supabase.from("class_subjects").insert({ class_id: cls, subject, sort_order: subjects.length });
      if (error) throw error;
    },
    onSuccess: () => { setNewSub(""); qc.invalidateQueries({ queryKey: ["class_subjects", cls] }); },
    onError: (e: Error) => toast.error(e.message.includes("duplicate") ? "এই বিষয় আগে থেকেই আছে" : "বিষয় যোগ করা যায়নি"),
  });
  const removeSubject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("class_subjects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["class_subjects", cls] }),
    onError: () => toast.error("বিষয় সরানো যায়নি"),
  });

  const save = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      const rows = list.flatMap((s) => subjects.filter((sub) => (marks[key(s.id, sub)] ?? "") !== "")
        .map((sub) => ({ student_id: s.id, exam_name: exam, subject: sub, marks: Number(marks[key(s.id, sub)]), updated_at: now })));
      if (rows.some((r) => isNaN(r.marks) || r.marks < 0 || r.marks > 100)) throw new Error("RANGE");
      if (rows.length === 0) throw new Error("EMPTY");
      const { error } = await supabase.from("exam_results").upsert(rows, { onConflict: "student_id,exam_name,subject" });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("সকল ফলাফল সংরক্ষিত হয়েছে"); qc.invalidateQueries({ queryKey: ["exam_results"] }); },
    onError: (e: Error) => toast.error(e.message === "RANGE" ? "নম্বর ০ থেকে ১০০ এর মধ্যে হতে হবে" : e.message === "EMPTY" ? "কোনো নম্বর দেওয়া হয়নি" : "সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  return (
    <Panel title="নম্বর ইনপুট">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Field label="পরীক্ষার নাম" htmlFor="ex"><NativeSelect id="ex" value={exam} onChange={(e) => setExam(e.target.value)}>{EXAMS.map((x) => <option key={x}>{x}</option>)}</NativeSelect></Field>
        <Field label="জামাত" htmlFor="cl"><ClassSelect id="cl" value={cls} onChange={setCls} /></Field>
      </div>
      {!cls ? <p className="py-8 text-center text-muted-foreground">জামাত নির্বাচন করুন</p> : (
        <>
          <div className="mb-4 rounded-lg border bg-muted/40 p-3">
            <p className="mb-2 text-sm font-medium">এই জামাতের কিতাব/বিষয়সমূহ</p>
            <div className="mb-3 flex flex-wrap gap-2">
              {(subjectsQ.data ?? []).length === 0 && <span className="text-sm text-muted-foreground">এখনো কোনো বিষয় যোগ করা হয়নি</span>}
              {(subjectsQ.data ?? []).map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 rounded-full border bg-background py-1 pl-3 pr-1 text-sm">
                  {s.subject}
                  <button type="button" aria-label={`${s.subject} সরান`} className="rounded-full p-0.5 text-destructive hover:bg-destructive/10"
                    onClick={() => confirm(`"${s.subject}" বিষয়টি এই জামাত থেকে সরাবেন?`) && removeSubject.mutate(s.id)}><X className="h-3.5 w-3.5" /></button>
                </span>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = newSub.trim(); if (v) addSubject.mutate(v); }}>
              <Input list="subjects" placeholder="নতুন কিতাব/বিষয়ের নাম" aria-label="নতুন কিতাব/বিষয়ের নাম" value={newSub} onChange={(e) => setNewSub(e.target.value)} />
              <datalist id="subjects">{SUBJECTS.filter((x) => !subjects.includes(x)).map((x) => <option key={x} value={x} />)}</datalist>
              <Button type="submit" variant="outline" className="shrink-0" disabled={addSubject.isPending} aria-busy={addSubject.isPending}>
                <Plus className="h-4 w-4" />{addSubject.isPending ? "বিষয় যোগ হচ্ছে…" : "বিষয় যোগ করুন"}
              </Button>
            </form>
          </div>
          {subjects.length === 0 ? <p className="py-6 text-center text-muted-foreground">নম্বর দিতে প্রথমে বিষয় যোগ করুন</p> : (
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="sticky left-0 z-10 bg-card">ছাত্র</TableHead>
                    {subjects.map((sub) => <TableHead key={sub} className="min-w-28 text-center">{sub}</TableHead>)}
                    <TableHead className="text-right">মোট</TableHead><TableHead>বিভাগ</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {list.length === 0 && <TableRow><TableCell colSpan={subjects.length + 3} className="py-8 text-center text-muted-foreground">এই জামাতে কোনো ছাত্র নেই</TableCell></TableRow>}
                    {list.map((s) => {
                      const vals = subjects.map((sub) => marks[key(s.id, sub)] ?? "").filter((v) => v !== "").map(Number);
                      const total = vals.reduce((a, b) => a + b, 0);
                      return (
                        <TableRow key={s.id}>
                          <TableCell className="sticky left-0 z-10 whitespace-nowrap bg-card">
                            <span className="font-medium">{s.name}</span> <span className="text-xs text-muted-foreground">({bn(s.admission_no)})</span>
                          </TableCell>
                          {subjects.map((sub) => {
                            const v = marks[key(s.id, sub)] ?? "";
                            const n = Number(v);
                            return (
                              <TableCell key={sub} className="p-1 text-center">
                                <Input type="number" min="0" max="100" step="0.5" className="h-8 text-center" aria-label={`${s.name} — ${sub}`}
                                  value={v} onChange={(e) => setMarks({ ...marks, [key(s.id, sub)]: e.target.value })} />
                                {v !== "" && n >= 0 && n <= 100 && <span className={"text-[11px] " + (n < 33 ? "text-destructive" : "text-success")}>{qawmiGrade(n)}</span>}
                              </TableCell>
                            );
                          })}
                          <TableCell className="text-right font-semibold">{vals.length ? fmt(total) : ""}</TableCell>
                          <TableCell className="whitespace-nowrap">{vals.length ? qawmiGrade(total / vals.length) : ""}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {list.length > 0 && <Button type="submit" className="mt-4" disabled={save.isPending} aria-busy={save.isPending}>
                {save.isPending ? "ফলাফল সংরক্ষণ হচ্ছে…" : "ফলাফল সংরক্ষণ করুন"}
              </Button>}
            </form>
          )}
        </>
      )}
    </Panel>
  );
}

type Student = { id: string; name: string; admission_no: string; father_name: string | null; class_id: string | null; classes: { name: string; department_id: string } | null };

function MeritTab() {
  const students = useStudents();
  const [exam, setExam] = useState<string>(EXAMS[0]);
  const [cls, setCls] = useState("");
  const results = useResults(exam);
  const [print, setPrint] = useState<"sheet" | MeritRow | null>(null);
  const classStudents = (students.data ?? []).filter((s) => s.class_id === cls) as Student[];
  const ids = new Set(classStudents.map((s) => s.id));
  const classResults = (results.data ?? []).filter((r) => ids.has(r.student_id));
  const merit = useMemo(() => meritList(classResults), [classResults]);
  const byId = new Map(classStudents.map((s) => [s.id, s]));
  const className = classStudents[0]?.classes?.name ?? "";

  const table = (withActions: boolean) => (
    <Table>
      <TableHeader><TableRow>
        <TableHead>মেধাক্রম</TableHead><TableHead>দাখেলা নং</TableHead><TableHead>ছাত্রের নাম</TableHead>
        <TableHead className="text-right">মোট নম্বর</TableHead><TableHead className="text-right">গড় নম্বর</TableHead><TableHead>সামগ্রিক বিভাগ</TableHead>
        {withActions && <TableHead />}
      </TableRow></TableHeader>
      <TableBody>
        {merit.map((m) => {
          const s = byId.get(m.student_id)!;
          return (
            <TableRow key={m.student_id}>
              <TableCell className="font-semibold">{bnOrdinal(m.position)}</TableCell>
              <TableCell>{bn(s.admission_no)}</TableCell>
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell className="text-right">{fmt(m.total)}</TableCell>
              <TableCell className="text-right">{fmt(m.average)}</TableCell>
              <TableCell>{qawmiGrade(m.average)}</TableCell>
              {withActions && <TableCell><Button size="sm" variant="outline" onClick={() => setPrint(m)}><FileText className="h-4 w-4" />মার্কশিট</Button></TableCell>}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  return (
    <Panel title="ক্লাসভিত্তিক মেধা তালিকা">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Field label="পরীক্ষার নাম" htmlFor="mex"><NativeSelect id="mex" value={exam} onChange={(e) => setExam(e.target.value)}>{EXAMS.map((x) => <option key={x}>{x}</option>)}</NativeSelect></Field>
        <Field label="জামাত" htmlFor="mcl"><ClassSelect id="mcl" value={cls} onChange={setCls} /></Field>
        <div className="flex items-end"><Button variant="outline" className="w-full" disabled={merit.length === 0} onClick={() => setPrint("sheet")}><Printer className="h-4 w-4" />রেজাল্ট শিট প্রিন্ট</Button></div>
      </div>
      {!cls ? <p className="py-8 text-center text-muted-foreground">জামাত নির্বাচন করুন</p>
        : merit.length === 0 ? <p className="py-8 text-center text-muted-foreground">এই পরীক্ষার কোনো ফলাফল নেই</p>
        : <div className="overflow-x-auto">{table(true)}</div>}
      {print === "sheet" && (
        <PrintSheet title="রেজাল্ট শিট" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setPrint(null)}>
          <div className="mx-auto max-w-4xl rounded-lg border-4 border-double border-emerald-700 bg-white p-6 text-gray-900">
            <PrintHeader subtitle={`${exam} — ফলাফল শিট`} />
            <p className="my-3 text-center font-medium">জামাত: {className}</p>
            {table(false)}
          </div>
        </PrintSheet>
      )}
      {print && print !== "sheet" && (
        <PrintSheet title="মার্কশিট" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setPrint(null)}>
          <Marksheet exam={exam} m={print} s={byId.get(print.student_id)!} rows={classResults.filter((r) => r.student_id === print.student_id)} total={merit.length} />
        </PrintSheet>
      )}
    </Panel>
  );
}

function PrintHeader({ subtitle }: { subtitle: string }) {
  const st = useSettings().data;
  return (
    <div className="border-b-2 border-emerald-700 pb-3 text-center">
      <div className="flex items-center justify-center gap-3">
        <Logo src={st?.logo_url} className="h-14 w-14" iconClass="h-7 w-7" />
        <h1 className="text-2xl font-bold text-emerald-800 sm:text-3xl">{st?.madrasa_name ?? MADRASA_NAME}</h1>
      </div>
      {st?.address && <p className="mt-1 text-sm text-gray-600">{st.address}</p>}
      <p className="mt-2 inline-block rounded-full bg-emerald-700 px-4 py-1 text-sm text-white">{subtitle}</p>
    </div>
  );
}

function Marksheet({ exam, m, s, rows, total }: { exam: string; m: MeritRow; s: Student; rows: Result[]; total: number }) {
  const depts = useDepartments();
  const dept = (depts.data ?? []).find((d) => d.id === s.classes?.department_id)?.name;
  const info = (k: string, v: string) => <div><span className="text-gray-600">{k}: </span><b>{v}</b></div>;
  return (
    <div className="mx-auto max-w-2xl rounded-lg border-[6px] border-double border-emerald-700 bg-white p-6 text-gray-900 sm:p-8">
      <PrintHeader subtitle={`একাডেমিক ট্রান্সক্রিপ্ট — ${exam}`} />
      <div className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
        {info("ছাত্রের নাম", s.name)}
        {info("দাখেলা নং", bn(s.admission_no))}
        {info("পিতার নাম", s.father_name || "—")}
        {info("বিভাগ ও জামাত", [dept, s.classes?.name].filter(Boolean).join(" — "))}
      </div>
      <table className="mt-4 w-full border-collapse text-sm">
        <thead><tr className="bg-emerald-700 text-white"><th className="border p-2 text-left">ক্রম</th><th className="border p-2 text-left">কিতাব/বিষয়</th><th className="border p-2 text-right">পূর্ণ নম্বর</th><th className="border p-2 text-right">প্রাপ্ত নম্বর</th><th className="border p-2 text-left">বিভাগ</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}><td className="border p-2">{bn(i + 1)}</td><td className="border p-2">{r.subject}</td><td className="border p-2 text-right">১০০</td><td className="border p-2 text-right">{fmt(Number(r.marks))}</td><td className="border p-2">{qawmiGrade(Number(r.marks))}</td></tr>
          ))}
          <tr className="bg-emerald-50 font-semibold"><td className="border p-2" colSpan={2}>মোট</td><td className="border p-2 text-right">{bn(rows.length * 100)}</td><td className="border p-2 text-right">{fmt(m.total)}</td><td className="border p-2">{qawmiGrade(m.average)}</td></tr>
        </tbody>
      </table>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-md bg-emerald-50 p-3 text-center text-sm">
        <div>গড় নম্বর<br /><b className="text-lg">{fmt(m.average)}</b></div>
        <div>সামগ্রিক বিভাগ<br /><b className="text-lg">{qawmiGrade(m.average)}</b></div>
        <div>মেধাক্রম<br /><b className="text-lg">{bnOrdinal(m.position)} / {bn(total)}</b></div>
      </div>
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-gray-700 pt-1">শ্রেণি শিক্ষক</div>
        <div className="border-t border-gray-700 pt-1">মুহতামিম</div>
      </div>
    </div>
  );
}
