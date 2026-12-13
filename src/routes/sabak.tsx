import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useDepartments, useStudents } from "@/hooks/use-school";
import { bn, qualityLabel, today } from "@/lib/madrasa";

export const Route = createFileRoute("/sabak")({
  head: () => ({
    meta: [
      { title: "হিফজ ও নূরানী সবক ট্র্যাকার | কওমি মাদ্রাসা" },
      { name: "description", content: "ছাত্রদের দৈনিক সবক, সাবকি ও আমুখতা" },
      { property: "og:title", content: "হিফজ ও নূরানী সবক ট্র্যাকার | কওমি মাদ্রাসা" },
      { property: "og:description", content: "ছাত্রদের দৈনিক সবক, সাবকি ও আমুখতা" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell title="হিফজ ও নূরানী সবক ট্র্যাকার">
      <SabakPage />
    </AppShell>
  ),
});

const empty = { student_id: "", date: today(), sabak: "", sabaki: "", amukhta: "", quality: "jayyid", teacher_remark: "" };
const qTone: Record<string, string> = { mumtaz: "bg-success/15 text-success", jayyid: "bg-accent text-accent-foreground", weak: "bg-destructive/15 text-destructive" };

function SabakPage() {
  const qc = useQueryClient();
  const depts = useDepartments();
  const students = useStudents();
  const [form, setForm] = useState(empty);
  const [filter, setFilter] = useState("");
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  // Only Noorani and Hifz students keep sabak logs
  const eligibleDepts = (depts.data ?? []).filter((d) => d.name !== "কিতাব বিভাগ").map((d) => d.id);
  const eligible = (students.data ?? []).filter((s) => s.classes && eligibleDepts.includes(s.classes.department_id));

  const logs = useQuery({
    queryKey: ["hifz_logs", filter],
    queryFn: async () => {
      let q = supabase.from("hifz_logs").select("*, students(name, admission_no)").order("date", { ascending: false }).order("created_at", { ascending: false }).limit(200);
      if (filter) q = q.eq("student_id", filter);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("hifz_logs").insert({
        ...form,
        sabak: form.sabak || null, sabaki: form.sabaki || null, amukhta: form.amukhta || null,
        teacher_remark: form.teacher_remark || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("সবক সংরক্ষিত হয়েছে");
      setForm({ ...empty, date: form.date });
      qc.invalidateQueries({ queryKey: ["hifz_logs"] });
    },
    onError: () => toast.error("সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Panel title="দৈনিক সবক এন্ট্রি">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="ছাত্র *" htmlFor="st">
            <NativeSelect id="st" required value={form.student_id} onChange={set("student_id")}>
              <option value="">নির্বাচন করুন</option>
              {eligible.map((s) => <option key={s.id} value={s.id}>{s.name} ({bn(s.admission_no)}) — {s.classes?.name}</option>)}
            </NativeSelect>
          </Field>
          <Field label="তারিখ" htmlFor="d"><Input id="d" type="date" required value={form.date} onChange={set("date")} /></Field>
          <Field label="সবক (নতুন পড়া)" htmlFor="sb"><Input id="sb" placeholder="যেমন: পারা ৫, পৃষ্ঠা ৩" value={form.sabak} onChange={set("sabak")} /></Field>
          <Field label="সাবকি (গত দিনের পড়া)" htmlFor="sbk"><Input id="sbk" value={form.sabaki} onChange={set("sabaki")} /></Field>
          <Field label="আমুখতা (পুরাতন পড়া)" htmlFor="am"><Input id="am" value={form.amukhta} onChange={set("amukhta")} /></Field>
          <Field label="মান" htmlFor="ql">
            <NativeSelect id="ql" value={form.quality} onChange={set("quality")}>
              {Object.entries(qualityLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </Field>
          <Field label="উস্তাদের মন্তব্য" htmlFor="rm"><Textarea id="rm" rows={2} value={form.teacher_remark} onChange={set("teacher_remark")} /></Field>
          <Button type="submit" className="w-full" disabled={add.isPending} aria-busy={add.isPending}>
            {add.isPending ? "সবক সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
          </Button>
        </form>
      </Panel>
      <Panel title="সবকের ইতিহাস">
        <NativeSelect aria-label="ছাত্র ফিল্টার" className="mb-4 sm:max-w-xs" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">সকল ছাত্র</option>
          {eligible.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </NativeSelect>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>তারিখ</TableHead><TableHead>ছাত্র</TableHead><TableHead>সবক</TableHead>
                <TableHead>সাবকি</TableHead><TableHead>আমুখতা</TableHead><TableHead>মান</TableHead><TableHead>মন্তব্য</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(logs.data ?? []).length === 0 && (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">কোনো রেকর্ড নেই</TableCell></TableRow>
              )}
              {(logs.data ?? []).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap">{bn(l.date)}</TableCell>
                  <TableCell className="font-medium">{l.students?.name}</TableCell>
                  <TableCell>{l.sabak}</TableCell><TableCell>{l.sabaki}</TableCell><TableCell>{l.amukhta}</TableCell>
                  <TableCell><span className={"rounded-full px-2 py-0.5 text-xs font-medium " + (qTone[l.quality] ?? "")}>{qualityLabel[l.quality]}</span></TableCell>
                  <TableCell className="max-w-48 truncate">{l.teacher_remark}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}
