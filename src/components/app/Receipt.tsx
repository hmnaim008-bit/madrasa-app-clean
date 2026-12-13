import { useSettings } from "@/hooks/use-school";
import { Logo } from "./Logo";
import { MADRASA_NAME, bn, fundLabel, taka } from "@/lib/madrasa";

export type ReceiptTx = {
  receipt_no: string | null; date: string; fund_category: string; purpose: string; amount: number | string;
  students?: { name: string; admission_no: string } | null;
};

export type SettingsLike = { madrasa_name: string; address: string | null; phone: string | null; logo_url: string | null } | null | undefined;

export function Receipt({ tx, settings }: { tx: ReceiptTx; settings?: SettingsLike }) {
  const q = useSettings();
  const st = settings ?? q.data;
  const row = (k: string, v: string) => (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] border-b border-dashed border-gray-300 py-2">
      <span className="text-gray-600">{k}</span><span className="font-medium">{v}</span>
    </div>
  );
  return (
    <div className="receipt mx-auto max-w-2xl rounded-lg border-[6px] border-double border-emerald-700 bg-white p-6 text-gray-900 sm:p-8">
      <div className="border-b-2 border-emerald-700 pb-4 text-center">
        <p className="text-sm text-emerald-700">بسم الله الرحمن الرحيم</p>
        <div className="mt-1 flex items-center justify-center gap-3">
          <Logo src={st?.logo_url} className="h-14 w-14" iconClass="h-7 w-7" />
          <h1 className="text-3xl font-bold text-emerald-800">{st?.madrasa_name ?? MADRASA_NAME}</h1>
        </div>
        {st?.address && <p className="mt-1 text-sm text-gray-600">{st.address}</p>}
        {st?.phone && <p className="text-sm text-gray-600">মোবাইল: {bn(st.phone)}</p>}
        <p className="mt-2 inline-block rounded-full bg-emerald-700 px-4 py-1 text-sm text-white">আদায় রসিদ</p>
      </div>
      <div className="mt-4 flex justify-between text-sm">
        <span>রসিদ নং: <b>{tx.receipt_no ? bn(tx.receipt_no) : "—"}</b></span>
        <span>তারিখ: <b>{bn(tx.date)}</b></span>
      </div>
      <div className="mt-4">
        {tx.students && row("ছাত্রের নাম", tx.students.name)}
        {tx.students && row("ভর্তি নম্বর", bn(tx.students.admission_no))}
        {row("ফান্ড", fundLabel[tx.fund_category] ?? tx.fund_category)}
        {row("খাত / উদ্দেশ্য", tx.purpose)}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-md bg-emerald-50 px-4 py-3">
        <span className="font-semibold">টাকার পরিমাণ</span>
        <span className="text-2xl font-bold text-emerald-800">{taka(Number(tx.amount))}</span>
      </div>
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-sm">
        <div className="border-t border-gray-700 pt-1">আদায়কারীর স্বাক্ষর</div>
        <div className="border-t border-gray-700 pt-1">মুহতামিম/হিসাবরক্ষক</div>
      </div>
    </div>
  );
}
