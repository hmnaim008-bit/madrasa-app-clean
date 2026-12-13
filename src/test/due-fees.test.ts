import { describe, expect, it } from "vitest";
import { dueStudents, waPhone } from "@/lib/madrasa";

const s = (id: string, boarding_type = "paid", monthly_fee = 500) => ({ id, boarding_type, monthly_fee });

describe("dueStudents", () => {
  it("excludes lillah and zero-fee students", () => {
    expect(dueStudents([s("a", "lillah"), s("b", "paid", 0), s("c")], [], 12, 2026).map((x) => x.id)).toEqual(["c"]);
  });
  it("removes students with an income for that fee month", () => {
    const txs = [{ type: "income", student_id: "a", date: "2027-01-03", fee_month: 12, fee_year: 2026 }];
    expect(dueStudents([s("a"), s("b")], txs, 12, 2026).map((x) => x.id)).toEqual(["b"]);
  });
  it("uses the date when no fee month is set, and ignores expenses", () => {
    const txs = [
      { type: "income", student_id: "a", date: "2026-12-10" },
      { type: "expense", student_id: "b", date: "2026-12-10" },
    ];
    expect(dueStudents([s("a"), s("b")], txs, 12, 2026).map((x) => x.id)).toEqual(["b"]);
  });
});

describe("waPhone", () => {
  it("adds 88 to numbers starting 01", () => expect(waPhone("01712-345678")).toBe("8801712345678"));
  it("keeps numbers already with 88", () => expect(waPhone("+8801712345678")).toBe("8801712345678"));
});
