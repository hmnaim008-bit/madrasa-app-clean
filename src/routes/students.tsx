import { createFileRoute } from "@tanstack/react-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, IdCard as IdIcon, Printer } from "lucide-react";
import { PrintSheet } from "@/components/app/PrintSheet";
import { IdCard, type IdStudent } from "@/components/app/IdCard";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field, NativeSelect } from "@/components/app/Field";
import { StudentAvatar } from "@/components/app/StudentAvatar";
import { PaginationControls } from "@/components/app/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useClasses, useDepartments, useStudents } from "@/hooks/use-school";
import { bn, taka, studentTypeLabel, boardingTypeLabel } from "@/lib/madrasa";
import { compressImage } from "@/lib/images";

export const Route = createFileRoute("/students")({
  head: () => ({
    meta: [
      { title: "ছাত্র ভর্তি ও তালিকা | কওমি মাদ্রাসা" },
      { name: "description", content: "নতুন ছাত্র ভর্তি, ছবি ও বিভাগভিত্তিক ছাত্র তালিকা" },
      { property: "og:title", content: "ছাত্র ভর্তি ও তালিকা | কওমি মাদ্রাসা" },
      { property: "og:description", content: "নতুন ছাত্র ভর্তি, ছবি ও বিভাগভিত্তিক ছাত্র তালিকা" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell title="ছাত্র ভর্তি ও তালিকা" adminOnly>
      <StudentsPage />
    </AppShell>
  ),
});

const empty = {
  admission_no: "", name: "", father_name: "", guardian_phone: "", class_id: "",
  student_type: "residential", boarding_type: "paid", monthly_fee: "",
};

type StudentWithClass = {
  id: string; admission_no: string; name: string; father_name: string | null; guardian_phone: string | null;
  class_id: string | null; student_type: string; boarding_type: string; monthly_fee: number;
  photo_url: string | null; classes: { name: string; department_id: string } | null;
};

const StudentListRow = memo(function StudentListRow({ s, onCard, onDelete, deleting }: {
  s: StudentWithClass;
  onCard: (student: StudentWithClass) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  return (
    <TableRow>
      <TableCell>{bn(s.admission_no)}</TableCell>
      <TableCell>
        <div className="flex min-w-40 items-center gap-2">
          <StudentAvatar name={s.name} photoPath={s.photo_url} />
          <span className="font-medium">{s.name}</span>
        </div>
      </TableCell>
      <TableCell>{s.father_name}</TableCell>
      <TableCell>{s.guardian_phone ? bn(s.guardian_phone) : ""}</TableCell>
      <TableCell>{s.classes?.name}</TableCell>
      <TableCell>{studentTypeLabel[s.student_type]}</TableCell>
      <TableCell>{boardingTypeLabel[s.boarding_type]}</TableCell>
      <TableCell>{taka(Number(s.monthly_fee))}</TableCell>
      <TableCell className="whitespace-nowrap">
        <Button variant="outline" size="sm" onClick={() => onCard(s)}>
          <IdIcon className="h-4 w-4" />আইডি কার্ড
        </Button>
        <Button variant="ghost" size="icon" aria-label={`${s.name} মুছুন`} disabled={deleting}
          onClick={() => confirm(`${s.name} কে মুছে ফেলবেন?`) && onDelete(s.id)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </TableCell>
    </TableRow>
  );
});

const PAGE_SIZE = 25;

function StudentsPage() {
  const qc = useQueryClient();
  const depts = useDepartments();
  const classes = useClasses();
  const students = useStudents();
  const [form, setForm] = useState(empty);
  const [dept, setDept] = useState("");
  const [cls, setCls] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [cards, setCards] = useState<IdStudent[] | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    if (!photoFile) { setPhotoPreview(null); return; }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const add = useMutation({
    mutationFn: async () => {
      const { data: inserted, error } = await supabase.from("students").insert({
        admission_no: form.admission_no.trim(),
        name: form.name.trim(),
        father_name: form.father_name || null,
        guardian_phone: form.guardian_phone || null,
        class_id: form.class_id || null,
        student_type: form.student_type,
        boarding_type: form.boarding_type,
        monthly_fee: Number(form.monthly_fee || 0),
      }).select("id").single();
      if (error) throw error;
      if (!photoFile) return { photoFailed: false };
      try {
        const photo = await compressImage(photoFile);
        const path = `${inserted.id}/photo.jpg`;
        const { error: uploadError } = await supabase.storage.from("student-photos").upload(path, photo, {
          contentType: "image/jpeg", cacheControl: "3600", upsert: true,
        });
        if (uploadError) throw uploadError;
        const { error: updateError } = await supabase.from("students").update({ photo_url: path }).eq("id", inserted.id);
        if (updateError) throw updateError;
        return { photoFailed: false };
      } catch {
        return { photoFailed: true };
      }
    },
    onSuccess: ({ photoFailed }) => {
      if (photoFailed) toast.warning("ছাত্র ভর্তি হয়েছে, তবে ছবি সংরক্ষণ করা যায়নি");
      else toast.success("ছাত্র ভর্তি সম্পন্ন হয়েছে");
      setForm(empty);
      setPhotoFile(null);
      if (photoInput.current) photoInput.current.value = "";
      qc.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (e: Error) =>
      toast.error(e.message.includes("duplicate") ? "এই ভর্তি নম্বর আগে থেকেই আছে" : "ছাত্র ভর্তি সংরক্ষণ ব্যর্থ হয়েছে"),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("students").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("ছাত্র মুছে ফেলা হয়েছে");
      qc.invalidateQueries({ queryKey: ["students"] });
    },
    onError: () => toast.error("ছাত্র মুছে ফেলা যায়নি"),
  });

  const classOptions = (classes.data ?? []).filter((c) => !dept || c.department_id === dept);
  const list = useMemo(() => (students.data ?? []).filter(
    (s) =>
      (!dept || s.classes?.department_id === dept) &&
      (!cls || s.class_id === cls) &&
      (!q || s.name.includes(q) || s.admission_no.includes(q)),
  ), [students.data, dept, cls, q]);
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE) as StudentWithClass[];
  useEffect(() => setPage(1), [dept, cls, q]);

  const deptName = useCallback((id?: string | null) => (depts.data ?? []).find((d) => d.id === id)?.name, [depts.data]);
  const toCard = useCallback((s: StudentWithClass): IdStudent => ({
    id: s.id, name: s.name, admission_no: s.admission_no, father_name: s.father_name, guardian_phone: s.guardian_phone,
    student_type: s.student_type, className: s.classes?.name, deptName: deptName(s.classes?.department_id), photoPath: s.photo_url,
  }), [deptName]);
  const showCard = useCallback((s: StudentWithClass) => setCards([toCard(s)]), [toCard]);
  const removeStudent = useCallback((id: string) => del.mutate(id), [del.mutate]);

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Panel title="নতুন ছাত্র ভর্তি">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ভর্তি নম্বর *" htmlFor="adm"><Input id="adm" required value={form.admission_no} onChange={set("admission_no")} /></Field>
            <Field label="মাসিক ফি (৳)" htmlFor="fee"><Input id="fee" type="number" min="0" value={form.monthly_fee} onChange={set("monthly_fee")} /></Field>
          </div>
          <Field label="ছাত্রের নাম *" htmlFor="name"><Input id="name" required value={form.name} onChange={set("name")} /></Field>
          <Field label="পিতার নাম" htmlFor="father"><Input id="father" value={form.father_name} onChange={set("father_name")} /></Field>
          <Field label="অভিভাবকের মোবাইল" htmlFor="phone"><Input id="phone" type="tel" value={form.guardian_phone} onChange={set("guardian_phone")} /></Field>
          <Field label="জামাত / শ্রেণি" htmlFor="cls">
            <NativeSelect id="cls" required value={form.class_id} onChange={set("class_id")}>
              <option value="">নির্বাচন করুন</option>
              {(depts.data ?? []).map((d) => (
                <optgroup key={d.id} label={d.name}>
                  {(classes.data ?? []).filter((c) => c.department_id === d.id).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ছাত্রের ধরন" htmlFor="stype">
              <NativeSelect id="stype" value={form.student_type} onChange={set("student_type")}>
                {Object.entries(studentTypeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </NativeSelect>
            </Field>
            <Field label="বোর্ডিং" htmlFor="btype">
              <NativeSelect id="btype" value={form.boarding_type} onChange={set("boarding_type")}>
                {Object.entries(boardingTypeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </NativeSelect>
            </Field>
          </div>
          <Field label="ছাত্রের ছবি" htmlFor="student-photo">
            <div className="flex items-center gap-3">
              {photoPreview ? <img src={photoPreview} alt="নির্বাচিত ছবি" className="h-16 w-16 rounded-full border object-cover" /> : <StudentAvatar name="নতুন ছাত্র" className="h-16 w-16" />}
              <div className="min-w-0 flex-1">
                <Input ref={photoInput} id="student-photo" type="file" accept="image/*" disabled={add.isPending}
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} />
                <p className="mt-1 text-xs text-muted-foreground">ছবি স্বয়ংক্রিয়ভাবে ১৫০×১৫০ ও ১৫০ কিলোবাইটের মধ্যে ছোট হবে</p>
              </div>
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={add.isPending} aria-busy={add.isPending}>
            {add.isPending ? "ভর্তি সংরক্ষণ হচ্ছে…" : "ভর্তি করুন"}
          </Button>
        </form>
      </Panel>

      <Panel title={`ছাত্র তালিকা (${bn(list.length)} জন)`}>
        <div className="mb-3 flex justify-end">
          <Button variant="outline" disabled={list.length === 0} onClick={() => setCards(list.map((s) => toCard(s as StudentWithClass)))}>
            <Printer className="h-4 w-4" />সকল আইডি কার্ড প্রিন্ট
          </Button>
        </div>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <NativeSelect aria-label="বিভাগ" value={dept} onChange={(e) => { setDept(e.target.value); setCls(""); }}>
            <option value="">সকল বিভাগ</option>
            {(depts.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="শ্রেণি" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">সকল শ্রেণি</option>
            {classOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>
          <Input placeholder="নাম বা ভর্তি নম্বর খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ভর্তি নং</TableHead><TableHead>ছবি ও নাম</TableHead><TableHead>পিতা</TableHead>
                <TableHead>মোবাইল</TableHead><TableHead>শ্রেণি</TableHead><TableHead>ধরন</TableHead>
                <TableHead>বোর্ডিং</TableHead><TableHead>ফি</TableHead><TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.isPending && <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">ছাত্র তালিকা লোড হচ্ছে…</TableCell></TableRow>}
              {students.isError && <TableRow><TableCell colSpan={9} className="py-8 text-center text-destructive">ছাত্র তালিকা আনা যায়নি</TableCell></TableRow>}
              {!students.isPending && !students.isError && list.length === 0 && (
                <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">কোনো ছাত্র পাওয়া যায়নি</TableCell></TableRow>
              )}
              {visible.map((s) => <StudentListRow key={s.id} s={s} onCard={showCard} onDelete={removeStudent} deleting={del.isPending} />)}
            </TableBody>
          </Table>
        </div>
        <PaginationControls page={safePage} pageCount={pageCount} onPage={setPage} />
      </Panel>
      {cards && (
        <PrintSheet title={`আইডি কার্ড (${bn(cards.length)}টি)`} printLabel="প্রিন্ট / PDF ডাউনলোড" onClose={() => setCards(null)}>
          <div className="mx-auto flex max-w-[190mm] flex-wrap justify-center gap-[5mm] bg-card p-[5mm]">
            {cards.map((c) => <IdCard key={c.id} s={c} />)}
          </div>
        </PrintSheet>
      )}
    </div>
  );
}
