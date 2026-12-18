import { describe, expect, it } from "vitest";
import {
  evaluateSavings,
  formatCurrencyBRL,
  formatHoursPtBR,
  parseNumericInput,
} from "@/lib/savings";

describe("parseNumericInput", () => {
  it("parses Brazilian decimal commas and thousands dots", () => {
    expect(parseNumericInput("40")).toBe(40);
    expect(parseNumericInput("40,5")).toBe(40.5);
    expect(parseNumericInput("1.250,75")).toBe(1250.75);
    expect(parseNumericInput("  ")).toBeNull();
    expect(Number.isNaN(parseNumericInput("abc"))).toBe(true);
  });
});

describe("evaluateSavings", () => {
  it("returns empty status when all fields are blank", () => {
    const res = evaluateSavings({
      currentHours: "",
      scenarioHours: "",
      hourCost: "",
    });
    expect(res.status).toBe("empty");
  });

  it("matches the documented synthetic example (40 -> 30h at R$ 50/h = R$ 500 gross)", () => {
    const res = evaluateSavings({
      currentHours: "40",
      scenarioHours: "30",
      hourCost: "50",
    });
    expect(res.status).toBe("valid");
    if (res.status === "valid") {
      expect(res.result.freedHours).toBe(10);
      expect(res.result.grossMonthlySavings).toBe(500);
      expect(res.result.netMonthlyResult).toBeNull();
      expect(res.result.isNetNegative).toBe(false);
    }
  });

  it("computes and flags negative net result when monthly costs exceed gross savings", () => {
    const res = evaluateSavings(
      {
        currentHours: "40",
        scenarioHours: "30",
        hourCost: "50",
        monthlyCosts: "600",
      },
      { includeMonthlyCosts: true }
    );
    expect(res.status).toBe("valid");
    if (res.status === "valid") {
      expect(res.result.grossMonthlySavings).toBe(500);
      expect(res.result.netMonthlyResult).toBe(-100);
      expect(res.result.isNetNegative).toBe(true);
    }
  });

  it("rejects scenarioHours greater than currentHours", () => {
    const res = evaluateSavings({
      currentHours: "20",
      scenarioHours: "25",
      hourCost: "50",
    });
    expect(res.status).toBe("invalid");
    expect(res.errors.scenarioHours).toContain("não podem exceder");
  });

  it("rejects negative values and non-numeric input", () => {
    const res = evaluateSavings(
      {
        currentHours: "-10",
        scenarioHours: "5",
        hourCost: "abc",
        monthlyCosts: "-100",
      },
      { includeMonthlyCosts: true }
    );
    expect(res.status).toBe("invalid");
    expect(res.errors.currentHours).toBeDefined();
    expect(res.errors.hourCost).toBeDefined();
    expect(res.errors.monthlyCosts).toBeDefined();
  });

  it("handles zero hours cleanly without negative zero", () => {
    const res = evaluateSavings({
      currentHours: "0",
      scenarioHours: "0",
      hourCost: "0",
    });
    expect(res.status).toBe("valid");
    if (res.status === "valid") {
      expect(res.result.freedHours).toBe(0);
      expect(res.result.grossMonthlySavings).toBe(0);
    }
  });
});

describe("formatters", () => {
  it("formats currency in pt-BR BRL and hours in pt-BR", () => {
    expect(formatCurrencyBRL(500)).toContain("500,00");
    expect(formatCurrencyBRL(-100)).toContain("100,00");
    expect(formatHoursPtBR(10)).toBe("10 h/mês");
    expect(formatHoursPtBR(10.5)).toBe("10,5 h/mês");
  });
});
