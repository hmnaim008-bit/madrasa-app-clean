import { describe, expect, it } from "vitest";
import { meritList, qawmiGrade } from "@/lib/madrasa";

describe("qawmiGrade", () => {
  it("uses the Qawmi division boundaries", () => {
    expect(qawmiGrade(100)).toBe("মুমতাজ");
    expect(qawmiGrade(80)).toBe("মুমতাজ");
    expect(qawmiGrade(79)).toBe("জায়্যিদ জিদ্দান");
    expect(qawmiGrade(65)).toBe("জায়্যিদ জিদ্দান");
    expect(qawmiGrade(64)).toBe("জায়্যিদ");
    expect(qawmiGrade(50)).toBe("জায়্যিদ");
    expect(qawmiGrade(49)).toBe("মাকবুল");
    expect(qawmiGrade(33)).toBe("মাকবুল");
    expect(qawmiGrade(32)).toBe("রাসিব");
  });
});

describe("meritList", () => {
  it("ranks by total marks, highest first", () => {
    const r = meritList([
      { student_id: "a", marks: 50 }, { student_id: "a", marks: 60 },
      { student_id: "b", marks: 90 }, { student_id: "b", marks: 80 },
      { student_id: "c", marks: 70 },
    ]);
    expect(r.map((x) => [x.student_id, x.position, x.total])).toEqual([["b", 1, 170], ["a", 2, 110], ["c", 3, 70]]);
    expect(r[0]!.average).toBe(85);
  });
});
