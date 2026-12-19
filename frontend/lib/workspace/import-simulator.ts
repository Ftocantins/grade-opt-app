import type { ImportBatch, ImportBatchFile, ImportFlag } from "./types";

/**
 * Pure staging & validation simulator for Assisted Import (Jornada §5.2, D06–D07).
 * - Accepts CSV, XLSX, PDF, DOCX up to MAX_IMPORT_BATCH_FILES per batch.
 * - Blocks consolidation until every "bloqueante" flag is resolved.
 */

export const MAX_IMPORT_BATCH_FILES = 6;
export const ALLOWED_IMPORT_FORMATS = ["CSV", "XLSX", "PDF", "DOCX"] as const;
export type AllowedImportFormat = (typeof ALLOWED_IMPORT_FORMATS)[number];

export interface ImportFilesValidation {
  valid: boolean;
  error?: string;
  parsedFiles: ImportBatchFile[];
}

function detectFormat(fileName: string): AllowedImportFormat | null {
  const ext = fileName.split(".").pop()?.toUpperCase();
  if (ext && (ALLOWED_IMPORT_FORMATS as readonly string[]).includes(ext)) {
    return ext as AllowedImportFormat;
  }
  return null;
}

function parserForFormat(
  format: AllowedImportFormat,
  fileName: string
): ImportBatchFile["parser"] {
  if (format === "CSV" || format === "XLSX") return "Parser tabular";
  if (fileName.toLowerCase().includes("scan") || fileName.toLowerCase().includes("digital")) {
    return "OCR simulado";
  }
  return "Parser documental";
}

export function validateImportFiles(fileNames: string[]): ImportFilesValidation {
  if (fileNames.length === 0) {
    return {
      valid: false,
      error: "Selecione pelo menos um arquivo (CSV, XLSX, PDF ou DOCX).",
      parsedFiles: [],
    };
  }

  if (fileNames.length > MAX_IMPORT_BATCH_FILES) {
    return {
      valid: false,
      error: `Limite de até ${MAX_IMPORT_BATCH_FILES} arquivos por lote (limite configurável no MVP).`,
      parsedFiles: [],
    };
  }

  const parsedFiles: ImportBatchFile[] = [];
  for (const name of fileNames) {
    const format = detectFormat(name);
    if (!format) {
      return {
        valid: false,
        error: `Formato não suportado em “${name}”. Utilize apenas CSV, XLSX, PDF ou DOCX.`,
        parsedFiles: [],
      };
    }
    parsedFiles.push({
      name,
      format,
      parser: parserForFormat(format, name),
      recordsExtracted: format === "XLSX" || format === "CSV" ? 8 : 3,
    });
  }

  return { valid: true, parsedFiles };
}

export function createDemoImportBatch(customFileNames?: string[]): ImportBatch {
  const fileNames =
    customFileNames && customFileNames.length > 0
      ? customFileNames
      : [
          "grade_semanal_exemplo.xlsx",
          "equipe_terapeutas.csv",
          "disponibilidades_scan.pdf",
          "observacoes_vinculos.docx",
        ];

  const check = validateImportFiles(fileNames);
  const files: ImportBatchFile[] = check.valid
    ? check.parsedFiles
    : [
        {
          name: "grade_semanal_exemplo.xlsx",
          format: "XLSX",
          parser: "Parser tabular",
          recordsExtracted: 8,
        },
      ];

  const flags: ImportFlag[] = [
    {
      id: `flag-avail-${Date.now()}`,
      severity: "bloqueante",
      sourceFile: files[2]?.name ?? files[0]!.name,
      entityLabel: "Paciente K (extraído)",
      field: "Disponibilidade de quinta-feira",
      question:
        "O documento digitalizado indica “quinta tarde”, sem especificar o horário exato. Qual janela devemos adotar?",
      currentValue: "Não especificado (OCR)",
      options: ["Qui 13h–15h", "Qui 14h–17h", "Indisponível às quintas"],
      resolved: false,
    },
    {
      id: `flag-spec-${Date.now() + 1}`,
      severity: "bloqueante",
      sourceFile: files[1]?.name ?? files[0]!.name,
      entityLabel: "Profissional 7 (extraído)",
      field: "Especialidade principal",
      question:
        "A sigla “Psico/TO” apareceu na coluna de função. Confirme a habilitação principal antes de consolidar:",
      currentValue: "Psico/TO (ambíguo)",
      options: ["Psicologia", "Terapia Ocupacional"],
      resolved: false,
    },
    {
      id: `flag-dup-${Date.now() + 2}`,
      severity: "aviso",
      sourceFile: files[0]!.name,
      entityLabel: "Paciente A",
      field: "Possível duplicidade",
      question:
        "Já existe um registro “Paciente A” na clínica. Deseja manter o cadastro atual e ignorar a linha duplicada?",
      currentValue: "Registro existente",
      options: ["Manter cadastro existente", "Revisar manualmente depois"],
      resolved: false,
    },
  ];

  return {
    id: `batch-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: "em_revisao",
    files,
    extractedCounts: {
      professionals: 1,
      patients: 2,
      appointments: 2,
    },
    flags,
  };
}

export function canConsolidateImportBatch(batch: ImportBatch): boolean {
  if (batch.status === "consolidado") return false;
  return batch.flags
    .filter((f) => f.severity === "bloqueante")
    .every((f) => f.resolved);
}
