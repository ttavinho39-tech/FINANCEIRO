export type ExtractionMethod = "text" | "ocr" | "mixed";

export interface StatementExtraction {
  ok: boolean;
  pages: number;
  processed_pages: number;
  extraction_method: ExtractionMethod;
  text: string;
  characters: number;
  truncated: boolean;
}

export interface StatementReaderOptions {
  endpoint: string;
  signal?: AbortSignal;
  apiKey?: string;
}

/**
 * Typed boundary for the Python PDF extraction service.
 * Never persist the PDF or send it to Firebase. The existing JS importer
 * remains responsible for transaction parsing, review flags and deduplication.
 */
export async function extractStatementPdf(
  file: File,
  options: StatementReaderOptions,
): Promise<StatementExtraction> {
  if (!/\.pdf$/i.test(file.name)) {
    throw new TypeError("Selecione um arquivo PDF.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new RangeError("O PDF excede o limite de 25 MB.");
  }

  const form = new FormData();
  form.append("file", file, file.name);
  const headers: Record<string, string> = {};
  if (options.apiKey) headers.Authorization = `Bearer ${options.apiKey}`;

  const response = await fetch(`${options.endpoint.replace(/\/$/, "")}/v1/extract`, {
    method: "POST",
    headers,
    body: form,
    signal: options.signal,
  });

  if (!response.ok) {
    let detail = "Falha ao processar o PDF.";
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // Keep the safe generic message for non-JSON proxy errors.
    }
    throw new Error(detail);
  }

  const result = (await response.json()) as StatementExtraction;
  if (!result.ok || typeof result.text !== "string" || result.text.trim().length < 30) {
    throw new Error("O serviço não encontrou texto suficiente neste PDF.");
  }
  return result;
}
