/**
 * Pure simulation logic for the GradeLeve administrative savings calculator.
 *
 * Implements the transparent prototype hypothesis from Jornada §3.2 and Style 01 §9:
 * - Never applies a hidden percentage of savings.
 * - Never equates administrative hours freed with clinical therapy slots or revenue.
 * - Shows gross estimate when monthly usage costs are not provided.
 * - Shows and explains negative net values when informed costs exceed gross savings.
 */

export interface SavingsRawInput {
  currentHours: string;
  scenarioHours: string;
  hourCost: string;
  monthlyCosts?: string;
}

export interface SavingsParsedInput {
  currentHours: number;
  scenarioHours: number;
  hourCost: number;
  monthlyCosts: number | null;
}

export type SavingsField =
  | "currentHours"
  | "scenarioHours"
  | "hourCost"
  | "monthlyCosts";

export type SavingsFieldErrors = Partial<Record<SavingsField, string>>;

export interface SavingsResult {
  currentHours: number;
  scenarioHours: number;
  hourCost: number;
  monthlyCosts: number | null;
  freedHours: number;
  grossMonthlySavings: number;
  netMonthlyResult: number | null;
  isNetNegative: boolean;
}

export type SavingsEvaluation =
  | { status: "empty"; errors: SavingsFieldErrors }
  | { status: "invalid"; errors: SavingsFieldErrors }
  | { status: "valid"; result: SavingsResult; errors: SavingsFieldErrors };

export const MAX_MONTHLY_HOURS = 744;
export const MAX_MONETARY_VALUE = 1_000_000;

/**
 * Parses a localized pt-BR or standard numeric string into a finite number.
 * Accepts "40", "40.5", "40,5", "1.200,50". Returns null for empty strings,
 * and NaN for malformed strings.
 */
export function parseNumericInput(raw: string | undefined): number | null {
  if (raw === undefined) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed === "") {
    return null;
  }

  // Allow optional leading minus so negative values are caught with a clear error message.
  let normalized = trimmed.replace(/\s+/g, "");
  const hasComma = normalized.includes(",");
  const hasDot = normalized.includes(".");

  if (hasComma && hasDot) {
    // Assume pt-BR thousands dot + decimal comma (e.g. "1.250,50")
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    normalized = normalized.replace(",", ".");
  }

  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return Number.NaN;
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function evaluateSavings(
  raw: SavingsRawInput,
  options: { includeMonthlyCosts?: boolean } = {}
): SavingsEvaluation {
  const includeMonthlyCosts = options.includeMonthlyCosts ?? false;
  const errors: SavingsFieldErrors = {};

  const currentTrimmed = raw.currentHours.trim();
  const scenarioTrimmed = raw.scenarioHours.trim();
  const costTrimmed = raw.hourCost.trim();
  const monthlyTrimmed = (raw.monthlyCosts ?? "").trim();

  if (
    currentTrimmed === "" &&
    scenarioTrimmed === "" &&
    costTrimmed === "" &&
    (!includeMonthlyCosts || monthlyTrimmed === "")
  ) {
    return { status: "empty", errors };
  }

  const currentHours = parseNumericInput(raw.currentHours);
  const scenarioHours = parseNumericInput(raw.scenarioHours);
  const hourCost = parseNumericInput(raw.hourCost);
  const monthlyCosts = includeMonthlyCosts
    ? parseNumericInput(raw.monthlyCosts)
    : null;

  if (currentHours === null) {
    errors.currentHours = "Informe as horas mensais atuais dedicadas à grade.";
  } else if (Number.isNaN(currentHours)) {
    errors.currentHours = "Digite um número válido de horas por mês.";
  } else if (currentHours < 0) {
    errors.currentHours = "O valor deve ser igual ou maior que zero.";
  } else if (currentHours > MAX_MONTHLY_HOURS) {
    errors.currentHours = `Informe um valor de até ${MAX_MONTHLY_HOURS} h/mês.`;
  }

  if (scenarioHours === null) {
    errors.scenarioHours =
      "Informe as horas mensais estimadas no cenário alternativo.";
  } else if (Number.isNaN(scenarioHours)) {
    errors.scenarioHours = "Digite um número válido para o cenário alternativo.";
  } else if (scenarioHours < 0) {
    errors.scenarioHours = "O valor deve ser igual ou maior que zero.";
  } else if (scenarioHours > MAX_MONTHLY_HOURS) {
    errors.scenarioHours = `Informe um valor de até ${MAX_MONTHLY_HOURS} h/mês.`;
  }

  if (
    currentHours !== null &&
    scenarioHours !== null &&
    !Number.isNaN(currentHours) &&
    !Number.isNaN(scenarioHours) &&
    currentHours >= 0 &&
    scenarioHours >= 0 &&
    scenarioHours > currentHours
  ) {
    errors.scenarioHours =
      "As horas do cenário alternativo não podem exceder as horas mensais atuais.";
  }

  if (hourCost === null) {
    errors.hourCost = "Informe o custo administrativo por hora em reais.";
  } else if (Number.isNaN(hourCost)) {
    errors.hourCost = "Digite um valor numérico válido em reais.";
  } else if (hourCost < 0) {
    errors.hourCost = "O custo por hora deve ser igual ou maior que zero.";
  } else if (hourCost > MAX_MONETARY_VALUE) {
    errors.hourCost = "Informe um custo por hora dentro de um limite plausível.";
  }

  if (includeMonthlyCosts && monthlyCosts !== null) {
    if (Number.isNaN(monthlyCosts)) {
      errors.monthlyCosts = "Digite um valor numérico válido para os custos mensais.";
    } else if (monthlyCosts < 0) {
      errors.monthlyCosts = "Os custos mensais devem ser iguais ou maiores que zero.";
    } else if (monthlyCosts > MAX_MONETARY_VALUE) {
      errors.monthlyCosts = "Informe um custo mensal dentro de um limite plausível.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return { status: "invalid", errors };
  }

  // All required fields are guaranteed valid finite non-negative numbers here.
  const validCurrent = currentHours as number;
  const validScenario = scenarioHours as number;
  const validHourCost = hourCost as number;
  const validMonthlyCosts = includeMonthlyCosts ? monthlyCosts : null;

  const freedHours = Math.max(0, validCurrent - validScenario);
  const grossMonthlySavings = freedHours * validHourCost;
  const netMonthlyResult =
    validMonthlyCosts !== null
      ? grossMonthlySavings - validMonthlyCosts
      : null;

  return {
    status: "valid",
    errors,
    result: {
      currentHours: validCurrent,
      scenarioHours: validScenario,
      hourCost: validHourCost,
      monthlyCosts: validMonthlyCosts,
      freedHours,
      grossMonthlySavings,
      netMonthlyResult,
      isNetNegative: netMonthlyResult !== null && netMonthlyResult < 0,
    },
  };
}

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const hoursFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

export function formatCurrencyBRL(value: number): string {
  // Avoid displaying "-R$ 0,00"
  const normalized = Object.is(value, -0) || Math.abs(value) < 0.005 ? 0 : value;
  return brlFormatter.format(normalized);
}

export function formatHoursPtBR(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value;
  return `${hoursFormatter.format(normalized)} h/mês`;
}
