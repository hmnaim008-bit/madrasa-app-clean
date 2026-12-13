import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, CalendarCheck, GraduationCap, LogOut, Printer, Receipt as ReceiptIcon, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "./Logo";
import { PrintSheet } from "./PrintSheet";
import { Receipt, type SettingsLike } from "./Receipt";
import { BN_MONTHS, MADRASA_NAME, attendanceLabel, bn, bnOrdinal, fundLabel, qawmiGrade, qualityLabel, studentTypeLabel, taka } from "@/lib/madrasa";

export type GuardianCreds = { phone: string; admission_no: string };
const KEY = "guardian_login";

/** Remembered for this browser tab only. */
export function loadGuardian(): GuardianCreds | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "null"); } catch { return null; }
}

type Portal = {
  student: { id: string; name: string; admission_no: string; father_name: string | null; student_type: string; class_name: string | null; dept_name: string | null };
  settings: SettingsLike & { established_year?: string | null };
  hifz: { date: string; sabak: string | null; sabaki: string | null; amukhta: string | null; quality: string; teacher_remark: string | null }[];
  attendance: { date: string; status: string }[];
  fees: { id: string; date: string; receipt_no: string | null; purpose: string; fund_category: string; amount: number }[];
  results: { id: string; exam_name: string; subject: string; marks: number }[];
  positions: { exam_name: string; position: number; of: number }[];
};

async function fetchPortal(c: GuardianCreds): Promise<Portal | null> {
  const { data, error } = await supabase.rpc("guardian_portal", { _phone: c.phone, _admission_no: c.admission_no });
  if (error) throw error;
  return data as unknown as Portal | null;
}

export function GuardianLogin({ onLogin }: { onLogin: (c: GuardianCreds) => void }) {
  const [phone, setPhone] = useState("");
  const [adm, setAdm] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      try {
        const c = { phone: phone.trim(), admission_no: adm.trim() };
        if (await fetchPortal(c)) { sessionStorage.setItem(KEY, JSON.stringify(c)); onLogin(c); }
        else toast.error("মোবাইল নম্বর বা দাখেলা নং মিলেনি");
      } catch { toast.error("লগইন ব্যর্থ হয়েছে, আবার চেষ্টা করুন"); }
      setBusy(false);
    }}>
      <div className="space-y-1.5">
        <Label htmlFor="gphone">অভিভাবকের মোবাইল নম্বর</Label>
        <Input id="gphone" type="tel" inputMode="tel" required placeholder="০১XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="gadm">দাখেলা নং</Label>
        <Input id="gadm" type="password" required value={adm} onChange={(e) => setAdm(e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={busy} aria-busy={busy}>{busy ? "লগইন হচ্ছে…" : "অভিভাবক লগইন"}</Button>
      <p className="text-center text-xs text-muted-foreground">ভর্তির সময় দেওয়া মোবাইল নম্বর ও ছাত্রের দাখেলা নং দিন</p>
    </form>
  );
}

type Tab = "sabak" | "att" | "fees" | "results";

export function GuardianPortal({ creds, onLogout }: { creds: GuardianCreds; onLogout: () => void }) {
  const q = useQuery({ queryKey: ["guardian_portal", creds], queryFn: () => fetchPortal(creds) });
  const [tab, setTab] = useState<Tab>("sabak");
  const logout = () => { sessionStorage.removeItem(KEY); onLogout(); };
  const d = q.data;
  const st = d?.settings;

  if (q.isSuccess && !d) { logout(); return null; }

  return (
    <div className="islamic-pattern min-h-screen">
      <header className="sticky top-0 z-10 bg-primary text-primary-foreground shadow">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <Logo src={st?.logo_url} className="h-10 w-10 bg-white" />
            <div className="min-w-0">
              <p className="truncate font-bold">{st?.madrasa_name ?? MADRASA_NAME}</p>
              <p className="text-xs opacity-80">অভিভাবক পোর্টাল</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={logout}><LogOut className="h-4 w-4" />লগআউট</Button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 p-4">
        {q.isLoading && <p className="py-10 text-center text-muted-foreground">লোড হচ্ছে…</p>}
        {q.isError && <p className="py-10 text-center text-destructive">তথ্য আনা যায়নি</p>}
        {d && <>
          <section className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><User className="h-8 w-8" /></div>
            <div className="min-w-0 space-y-0.5 text-sm">
              <p className="text-lg font-bold">{d.student.name}</p>
              <p><span className="text-muted-foreground">দাখেলা নং:</span> {bn(d.student.admission_no)}</p>
              <p><span className="text-muted-foreground">বিভাগ ও জামাত:</span> {[d.student.dept_name, d.student.class_name].filter(Boolean).join(" — ") || "—"}</p>
              <p><span className="text-muted-foreground">ধরন:</span> {studentTypeLabel[d.student.student_type] ?? d.student.student_type}</p>
            </div>
          </section>
          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist">
            {([["sabak", "দৈনিক সবক", BookOpen], ["att", "উপস্থিতি", CalendarCheck], ["fees", "বেতন ও রসিদ", ReceiptIcon], ["results", "পরীক্ষার ফলাফল", GraduationCap]] as const).map(([k, l, I]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={"flex flex-col items-center gap-1 rounded-xl border p-3 text-sm font-medium shadow-sm " + (tab === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
                <I className="h-5 w-5" />{l}
              </button>
            ))}
          </nav>
          <section className="rounded-xl border bg-card p-4 shadow-sm">
            {tab === "sabak" && <SabakView d={d} />}
            {tab === "att" && <AttendanceView d={d} />}
            {tab === "fees" && <FeesView d={d} />}
            {tab === "results" && <ResultsView d={d} />}
          </section>
        </>}
      </main>
    </div>
  );
}

const Empty = ({ t }: { t: string }) => <p className="py-8 text-center text-muted-foreground">{t}</p>;

function SabakView({ d }: { d: Portal }) {
  if (d.hifz.length === 0) return <Empty t="কোনো সবকের তথ্য নেই" />;
  return (
    <div className="space-y-3">
      {d.hifz.map((h, i) => (
        <div key={i} className="rounded-lg border p-3 text-sm">
          <div className="mb-2 flex items-center justify-between">
            <b>{bn(h.date)}</b>
            <span className={"rounded-full px-2 py-0.5 text-xs " + (h.quality === "weak" ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success")}>{qualityLabel[h.quality] ?? h.quality}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div><p className="text-xs text-muted-foreground">নতুন সবক</p><p>{h.sabak || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">সাত সবক</p><p>{h.sabaki || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">আমুখতা</p><p>{h.amukhta || "—"}</p></div>
          </div>
          {h.teacher_remark && <p className="mt-2 rounded bg-muted p-2 text-xs"><span className="text-muted-foreground">উস্তাদের মন্তব্য:</span> {h.teacher_remark}</p>}
        </div>
      ))}
    </div>
  );
}

function AttendanceView({ d }: { d: Portal }) {
  if (d.attendance.length === 0) return <Empty t="কোনো হাজিরার তথ্য নেই" />;
  const months = new Map<string, Record<string, number>>();
  for (const a of d.attendance) {
    const k = a.date.slice(0, 7);
    const m = months.get(k) ?? { present: 0, absent: 0, leave: 0 };
    m[a.status] = (m[a.status] ?? 0) + 1;
    months.set(k, m);
  }
  const color: Record<string, string> = { present: "text-success", absent: "text-destructive", leave: "text-amber-600" };
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {[...months].map(([k, m]) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-3 text-sm">
            <b>{BN_MONTHS[Number(k.slice(5)) - 1]} {bn(k.slice(0, 4))}</b>
            <div className="flex gap-3">
              {(["present", "absent", "leave"] as const).map((s) => <span key={s} className={color[s]}>{attendanceLabel[s]}: <b>{bn(m[s] ?? 0)}</b></span>)}
            </div>
          </div>
        ))}
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">সাম্প্রতিক হাজিরা</p>
        <div className="flex flex-wrap gap-2">
          {d.attendance.slice(0, 20).map((a) => (
            <span key={a.date} className={"rounded-md border px-2 py-1 text-xs " + color[a.status]}>{bn(a.date.slice(5))} · {attendanceLabel[a.status]}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function FeesView({ d }: { d: Portal }) {
  const [r, setR] = useState<Portal["fees"][number] | null>(null);
  if (d.fees.length === 0) return <Empty t="কোনো পরিশোধিত ফি নেই" />;
  return (
    <div className="space-y-2">
      {d.fees.map((f) => (
        <div key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-3 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium">{f.purpose}</p>
            <p className="text-xs text-muted-foreground">{bn(f.date)} · {fundLabel[f.fund_category]}{f.receipt_no ? ` · রসিদ ${bn(f.receipt_no)}` : ""}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <b className="text-success">{taka(Number(f.amount))}</b>
            <Button size="sm" variant="outline" onClick={() => setR(f)}><Printer className="h-3.5 w-3.5" />রসিদ ডাউনলোড</Button>
          </div>
        </div>
      ))}
      {r && (
        <PrintSheet title="রসিদ" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setR(null)}>
          <Receipt tx={{ ...r, students: { name: d.student.name, admission_no: d.student.admission_no } }} settings={d.settings} />
        </PrintSheet>
      )}
    </div>
  );
}

function ResultsView({ d }: { d: Portal }) {
  const [sheet, setSheet] = useState<string | null>(null);
  const exams = [...new Set(d.results.map((r) => r.exam_name))];
  if (exams.length === 0) return <Empty t="কোনো পরীক্ষার ফলাফল নেই" />;
  return (
    <div className="space-y-4">
      {exams.map((ex) => {
        const rows = d.results.filter((r) => r.exam_name === ex);
        const total = rows.reduce((a, r) => a + Number(r.marks), 0);
        const pos = d.positions.find((p) => p.exam_name === ex);
        return (
          <div key={ex} className="rounded-lg border p-3">
            <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <b className="truncate">{ex}</b>
              <Button size="sm" variant="outline" onClick={() => setSheet(ex)}><Printer className="h-3.5 w-3.5" />মার্কশিট</Button>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {rows.map((r) => <tr key={r.id} className="border-b"><td className="py-1">{r.subject}</td><td className="py-1 text-right">{bn(Number(r.marks))}</td><td className="py-1 pl-3 text-xs text-muted-foreground">{qawmiGrade(Number(r.marks))}</td></tr>)}
              </tbody>
            </table>
            <p className="mt-2 text-sm">মোট: <b>{bn(total)}</b> · গড়: <b>{bn(Number((total / rows.length).toFixed(2)))}</b> · বিভাগ: <b>{qawmiGrade(total / rows.length)}</b>{pos && <> · মেধাক্রম: <b>{bnOrdinal(pos.position)}</b></>}</p>
          </div>
        );
      })}
      {sheet && (
        <PrintSheet title="মার্কশিট" printLabel="প্রিন্ট / PDF সেভ করুন" onClose={() => setSheet(null)}>
          <Marksheet d={d} exam={sheet} />
        </PrintSheet>
      )}
    </div>
  );
}

function Marksheet({ d, exam }: { d: Portal; exam: string }) {
  const st = d.settings;
  const rows = d.results.filter((r) => r.exam_name === exam);
  const total = rows.reduce((a, r) => a + Number(r.marks), 0);
  const avg = rows.length ? total / rows.length : 0;
  const pos = d.positions.find((p) => p.exam_name === exam);
  return (
    <div className="mx-auto max-w-2xl rounded-lg border-[6px] border-double border-emerald-700 bg-white p-6 text-gray-900 sm:p-8">
      <div className="border-b-2 border-emerald-700 pb-3 text-center">
        <div className="flex items-center justify-center gap-3">
          <Logo src={st?.logo_url} className="h-14 w-14" iconClass="h-7 w-7" />
          <h1 className="text-2xl font-bold text-emerald-800 sm:text-3xl">{st?.madrasa_name ?? MADRASA_NAME}</h1>
        </div>
        {st?.address && <p className="mt-1 text-sm text-gray-600">{st.address}</p>}
        <p className="mt-2 inline-block rounded-full bg-emerald-700 px-4 py-1 text-sm text-white">একাডেমিক ট্রান্সক্রিপ্ট — {exam}</p>
      </div>
      <div className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
        <div><span className="text-gray-600">ছাত্রের নাম: </span><b>{d.student.name}</b></div>
        <div><span className="text-gray-600">দাখেলা নং: </span><b>{bn(d.student.admission_no)}</b></div>
        <div><span className="text-gray-600">পিতার নাম: </span><b>{d.student.father_name || "—"}</b></div>
        <div><span className="text-gray-600">বিভাগ ও জামাত: </span><b>{[d.student.dept_name, d.student.class_name].filter(Boolean).join(" — ")}</b></div>
      </div>
      <table className="mt-4 w-full border-collapse text-sm">
        <thead><tr className="bg-emerald-700 text-white"><th className="border p-2 text-left">ক্রম</th><th className="border p-2 text-left">কিতাব/বিষয়</th><th className="border p-2 text-right">পূর্ণ নম্বর</th><th className="border p-2 text-right">প্রাপ্ত নম্বর</th><th className="border p-2 text-left">বিভাগ</th></tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={r.id}><td className="border p-2">{bn(i + 1)}</td><td className="border p-2">{r.subject}</td><td className="border p-2 text-right">১০০</td><td className="border p-2 text-right">{bn(Number(r.marks))}</td><td className="border p-2">{qawmiGrade(Number(r.marks))}</td></tr>)}
          <tr className="bg-emerald-50 font-semibold"><td className="border p-2" colSpan={2}>মোট</td><td className="border p-2 text-right">{bn(rows.length * 100)}</td><td className="border p-2 text-right">{bn(total)}</td><td className="border p-2">{qawmiGrade(avg)}</td></tr>
        </tbody>
      </table>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-md bg-emerald-50 p-3 text-center text-sm">
        <div>গড় নম্বর<br /><b className="text-lg">{bn(Number(avg.toFixed(2)))}</b></div>
        <div>সামগ্রিক বিভাগ<br /><b className="text-lg">{qawmiGrade(avg)}</b></div>
        <div>মেধাক্রম<br /><b className="text-lg">{pos ? `${bnOrdinal(pos.position)} / ${bn(pos.of)}` : "—"}</b></div>
      </div>
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-gray-700 pt-1">শ্রেণি শিক্ষক</div>
        <div className="border-t border-gray-700 pt-1">মুহতামিম</div>
      </div>
    </div>
  );
}
