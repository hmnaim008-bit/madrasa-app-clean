import { User } from "lucide-react";
import { useSettings } from "@/hooks/use-school";
import { Logo } from "./Logo";
import { MADRASA_NAME, bn, studentTypeLabel } from "@/lib/madrasa";

export type IdStudent = {
  id: string; name: string; admission_no: string; father_name: string | null; guardian_phone: string | null;
  student_type: string; className?: string | undefined; deptName?: string | undefined; photoPath?: string | null;
};

/** Vertical CR80 card: 54mm x 85.6mm */
export function IdCard({ s }: { s: IdStudent }) {
  const st = useSettings().data;
  const row = (k: string, v: string) => (
    <div className="grid grid-cols-[19mm_minmax(0,1fr)] gap-1"><span className="text-gray-500">{k}</span><span className="font-medium break-words">: {v}</span></div>
  );
  return (
    <div className="id-card flex h-[85.6mm] w-[54mm] flex-col overflow-hidden rounded-[3mm] border border-emerald-700 bg-white text-gray-900 shadow-sm">
      <div className="bg-emerald-700 px-2 py-2 text-center text-white">
        <div className="flex items-center justify-center gap-1">
          {st?.logo_url && <Logo src={st.logo_url} className="h-6 w-6 bg-white" />}
          <p className="text-[11px] font-bold leading-tight">{st?.madrasa_name ?? MADRASA_NAME}</p>
        </div>
        {st?.address && <p className="text-[6.5px] leading-tight opacity-90">{st.address}</p>}
        <p className="mt-0.5 text-[8px] opacity-90">পরিচয়পত্র (Student ID Card)</p>
      </div>
      <div className="flex flex-1 flex-col items-center px-2 pt-2">
        <div className="flex h-[22mm] w-[18mm] items-center justify-center rounded border-2 border-emerald-700 bg-emerald-50 text-emerald-700"><User className="h-8 w-8" /></div>
        <p className="mt-1 text-center text-[11px] font-bold leading-tight">{s.name}</p>
        <div className="mt-1 w-full space-y-0.5 text-[7.5px] leading-snug">
          {row("দাখেলা নং", bn(s.admission_no))}
          {row("বিভাগ ও জামাত", [s.deptName, s.className].filter(Boolean).join(" — ") || "—")}
          {row("পিতার নাম", s.father_name || "—")}
          {row("ধরন", studentTypeLabel[s.student_type] ?? s.student_type)}
          {row("জরুরি মোবাইল", s.guardian_phone ? bn(s.guardian_phone) : "—")}
        </div>
        {st?.phone && <p className="mt-auto text-[6.5px] text-gray-500">মাদ্রাসা: {bn(st.phone)}</p>}
        <div className="mt-auto mb-2 w-3/4 border-t border-gray-700 pt-0.5 text-center text-[7px]">মুহতামিমের স্বাক্ষর</div>
      </div>
      <div className="h-1.5 bg-emerald-700" />
    </div>
  );
}
