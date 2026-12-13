import { describe, expect, it } from "vitest";
import { fundBalance } from "@/lib/madrasa";

describe("fundBalance", () => {
  it("keeps general and zakat/lillah funds separate", () => {
    const txs = [
      { type: "income", fund_category: "general_fund", amount: 1000 },
      { type: "expense", fund_category: "general_fund", amount: 300 },
      { type: "income", fund_category: "zakat_lillah_fund", amount: 500 },
    ];
    expect(fundBalance(txs, "general_fund")).toBe(700);
    expect(fundBalance(txs, "zakat_lillah_fund")).toBe(500);
  });
});
