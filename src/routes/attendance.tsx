import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useClasses, useDepartments, useStudents } from "@/hooks/use-school";
import { attendanceLabel, bn, today } from "@/lib/madrasa";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/attendance")({
  head: () => ({
    meta: [
      { title: "দৈনিক হাজিরা | কওমি মাদ্রাসা" },
      { name: "description", content: "তারিখ ও শ্রেণি অনুযায়ী ছাত্রদের হাজিরা" },
      { property: "og:title", content: "দৈনিক হাজিরা | কওমি মাদ্রাসা" },
      { property: "og:description", content: "তারিখ ও শ্রেণি অনুযায়ী ছাত্রদের হাজিরা" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell title="দৈনিক হাজিরা">
      <AttendancePage />
    </AppShell>
  ),
});

const statuses = ["present", "absent", "leave"] as const;
const tone: Record<string, string> = {
  present: "bg-success text-primary-foreground border-success",
  absent: "bg-destructive text-destructive-foreground border-destructive",
  leave: "bg-warning text-foreground border-warning",
};

function AttendancePage() {
  const qc = useQueryClient();
  const depts = useDepartments();
  const classes = useClasses();
  const students = useStudents();
  const [date, setDate] = useState(today());
  const [cls, setCls] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});

  const roster = (students.data ?? []).filter((s) => s.class_id === cls);
  const ids = roster.map((s) => s.id);
  const existing = useQuery({
    queryKey: ["attendance", date, cls],
    enabled: !!cls,
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance").select("student_id, status").eq("date", date).in("student_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    const m: Record<string, string> = {};
    for (const s of roster) m[s.id] = "present";
    for (const a of existing.data ?? []) m[a.student_id] = a.status;
    setMarks(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing.data, cls, students.data]);

  const save = useMutation({
    mutationFn: async () => {
      const rows = roster.map((s) => ({ student_id: s.id, date, status: marks[s.id] ?? "present" }));
      const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("হাজিরা সংরক্ষিত হয়েছে");
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: () => toast.error("হাজিরা সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  const count = (st: string) => Object.values(marks).filter((v) => v === st).length;

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="তারিখ" htmlFor="date"><Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="জামাত / শ্রেণি" htmlFor="cls">
            <NativeSelect id="cls" value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="">নির্বাচন করুন</option>
              {(depts.data ?? []).map((d) => (
                <optgroup key={d.id} label={d.name}>
                  {(classes.data ?? []).filter((c) => c.department_id === d.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </Panel>
      {cls && (
        <Panel title={`ছাত্র তালিকা (${bn(roster.length)} জন)`}>
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            {statuses.map((s) => (
              <span key={s} className="rounded-full bg-muted px-3 py-1">{attendanceLabel[s]}: <b>{bn(count(s))}</b></span>
            ))}
          </div>
          {roster.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">এই শ্রেণিতে কোনো ছাত্র নেই</p>
          ) : (
            <ul className="divide-y">
              {roster.map((s) => (
                <li key={s.id} className="grid grid-cols-1 gap-2 py-3 sm:flex sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">ভর্তি নং {bn(s.admission_no)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2" role="radiogroup" aria-label={s.name}>
                    {statuses.map((st) => (
                      <button key={st} type="button" role="radio" aria-checked={marks[s.id] === st}
                        onClick={() => setMarks({ ...marks, [s.id]: st })}
                        className={cn("rounded-md border px-3 py-1.5 text-sm transition-colors",
                          marks[s.id] === st ? tone[st] : "bg-background hover:bg-muted")}>
                        {attendanceLabel[st]}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {roster.length > 0 && (
            <Button className="mt-4 w-full sm:w-auto" onClick={() => save.mutate()}
              disabled={save.isPending || existing.isPending || existing.isError} aria-busy={save.isPending}>
              {save.isPending ? "হাজিরা সংরক্ষণ হচ্ছে…" : existing.isPending ? "আগের হাজিরা লোড হচ্ছে…" : "হাজিরা সংরক্ষণ করুন"}
            </Button>
          )}
        </Panel>
      )}
    </div>
  );
}
