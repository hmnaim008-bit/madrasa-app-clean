export const MADRASA_NAME = "সাটুরিয়া মডেল মাদ্‌রাসা";

export const studentTypeLabel: Record<string, string> = {
  residential: "আবাসিক",
  non_residential: "অনাবাসিক",
  day_care: "ডে-কেয়ার",
};
export const boardingTypeLabel: Record<string, string> = {
  paid: "বেতনভুক্ত",
  lillah: "লিল্লাহ",
  half_free: "অর্ধ-ফ্রি",
};
export const attendanceLabel: Record<string, string> = {
  present: "উপস্থিত",
  absent: "অনুপস্থিত",
  leave: "ছুটি",
};
export const qualityLabel: Record<string, string> = {
  mumtaz: "মুমতায",
  jayyid: "জায়্যিদ",
  weak: "দুর্বল",
};
export const fundLabel: Record<string, string> = {
  general_fund: "সাধারণ ফান্ড",
  zakat_lillah_fund: "যাকাত ও লিল্লাহ ফান্ড",
};
export const txTypeLabel: Record<string, string> = { income: "আয়", expense: "ব্যয়" };

const bnDigits = "০১২৩৪৫৬৭৮৯";
export function bn(n: number | string): string {
  return String(n).replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
}
export function taka(n: number): string {
  return "৳ " + bn(n.toLocaleString("en-IN", { maximumFractionDigits: 2 }));
}
export function today(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export type Tx = { type: string; fund_category: string; amount: number };
/** Balance of one fund only; the two funds never mix. */
export function fundBalance(txs: Tx[], fund: string): number {
  return txs
    .filter((t) => t.fund_category === fund)
    .reduce((s, t) => s + (t.type === "income" ? Number(t.amount) : -Number(t.amount)), 0);
}

export const EXAMS = ["১ম সাময়িক পরীক্ষা", "২য় সাময়িক পরীক্ষা", "বার্ষিক পরীক্ষা"] as const;
export const SUBJECTS = ["কুরআন মাজীদ", "কায়দা", "হাদিস", "ফিকহ", "বাংলা", "গণিত"] as const;

/** Qawmi division for marks out of 100. */
export function qawmiGrade(marks: number): string {
  if (marks >= 80) return "মুমতাজ";
  if (marks >= 65) return "জায়্যিদ জিদ্দান";
  if (marks >= 50) return "জায়্যিদ";
  if (marks >= 33) return "মাকবুল";
  return "রাসিব";
}

/** Bengali ordinal: ১ম, ২য়, ৩য়, ৪র্থ, ৫ম… */
export function bnOrdinal(n: number): string {
  const suf = n === 1 ? "ম" : n === 2 || n === 3 ? "য়" : n === 4 ? "র্থ" : n === 6 ? "ষ্ঠ" : n >= 5 && n <= 10 ? "ম" : "তম";
  return bn(n) + suf;
}

export type MeritRow = { student_id: string; total: number; average: number; count: number; position: number };
/** Ranks students by total marks (highest first); equal totals share a position. Average is over subjects entered. */
export function meritList(results: { student_id: string; marks: number | string }[]): MeritRow[] {
  const by = new Map<string, { total: number; count: number }>();
  for (const r of results) {
    const e = by.get(r.student_id) ?? { total: 0, count: 0 };
    e.total += Number(r.marks); e.count += 1;
    by.set(r.student_id, e);
  }
  const rows = [...by].map(([student_id, e]) => ({ student_id, total: e.total, count: e.count, average: e.total / e.count, position: 0 }))
    .sort((a, b) => b.total - a.total);
  rows.forEach((r, i) => { r.position = i > 0 && rows[i - 1]!.total === r.total ? rows[i - 1]!.position : i + 1; });
  return rows;
}

export const DESIGNATIONS = ["মুহতামিম", "নাযেমে তালিমাত", "সিনিয়র উস্তাদ", "হিফজ উস্তাদ", "নূরানী উস্তাদ", "বাবুর্চি/অন্যান্য"] as const;
export const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"] as const;
export const PAYMENT_METHODS = ["নগদ ক্যাশ", "বিকাশ", "নগদ মোবাইল ব্যাংকিং", "ব্যাংক অ্যাকাউন্ট"] as const;

export type FeeStudent = { id: string; boarding_type: string; monthly_fee: number | string };
export type FeeTx = { type: string; student_id: string | null; date: string; fee_month?: number | null; fee_year?: number | null };
/** Paying students (not lillah, fee > 0) with no income record for that month. Month is 1-12.
 *  A transaction counts for its fee_month/fee_year, or — when those are empty — for the month of its date. */
export function dueStudents<S extends FeeStudent>(students: S[], txs: FeeTx[], month: number, year: number): S[] {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const paid = new Set(
    txs.filter((t) => t.type === "income" && t.student_id &&
      (t.fee_month != null ? t.fee_month === month && t.fee_year === year : t.date.startsWith(prefix)))
      .map((t) => t.student_id),
  );
  return students.filter((s) => s.boarding_type !== "lillah" && Number(s.monthly_fee) > 0 && !paid.has(s.id));
}

/** Bangladesh number for wa.me: digits only, "01…" becomes "8801…". */
export function waPhone(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("01") ? "88" + d : d;
}
