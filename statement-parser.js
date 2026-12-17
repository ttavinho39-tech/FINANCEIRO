/**
 * US GURI FINANÇAS — Leitor de extratos PDF (Inter, Mercado Pago, PicPay, Itaú, Bradesco e Nubank)
 * Uso: const result = await window.USGuriStatementParser.readPDF(file)
 * Não envia o PDF para servidor: a extração ocorre no navegador.
 * Resultado precisa ser revisado antes de importar para os lançamentos.
 */
(function (global) {
  "use strict";

  const BANKS = [
    { id: "inter", name: "Inter", keys: ["BANCO INTER", "INTER S.A.", "CONTA DIGITAL INTER"] },
    { id: "mercado-pago", name: "Mercado Pago", keys: ["MERCADO PAGO", "MERCADOPAGO", "MELI"] },
    { id: "picpay", name: "PicPay", keys: ["PICPAY", "PICPAY SERVICOS"] },
    { id: "itau", name: "Itaú", keys: ["ITAU", "ITAÚ", "BANCO ITAU"] },
    { id: "bradesco", name: "Bradesco", keys: ["BRADESCO", "BANCO BRADESCO"] },
    { id: "nubank", name: "Nubank", keys: ["NUBANK", "NU PAGAMENTOS", "NU FINANCEIRA"] }
  ];

  const MONTHS = {
    JAN: "01", FEV: "02", MAR: "03", ABR: "04", MAI: "05", JUN: "06",
    JUL: "07", AGO: "08", SET: "09", OUT: "10", NOV: "11", DEZ: "12"
  };

  function normalize(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim().toUpperCase();
  }

  function detectBank(text) {
    const source = normalize(text);
    let best = null;
    for (const bank of BANKS) {
      const hits = bank.keys.reduce((n, key) => n + (source.includes(normalize(key)) ? 1 : 0), 0);
      if (hits && (!best || hits > best.hits)) best = { ...bank, hits };
    }
    return best ? { id: best.id, name: best.name, confidence: best.hits > 1 ? "alta" : "média" } :
      { id: "desconhecido", name: "Banco não identificado", confidence: "baixa" };
  }

  function parseDate(value) {
    const s = String(value || "").trim();
    let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
    if (m) {
      let y = Number(m[3]); if (y < 100) y += y < 70 ? 2000 : 1900;
      const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
      if (d.getFullYear() === y && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[1]))
        return y + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
    }
    m = normalize(s).match(/^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/);
    if (m && MONTHS[m[2]]) return m[3] + "-" + MONTHS[m[2]] + "-" + m[1].padStart(2, "0");
    return null;
  }

  function parseMoney(raw) {
    if (!raw) return null;
    let s = String(raw).replace(/R\$\s?/gi, "").replace(/\s/g, "").replace(/[^\d,.-]/g, "");
    if (!/\d/.test(s)) return null;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  }

  function inferType(description, signedValue, bank, rawLine) {
    const d = normalize(description + " " + rawLine);
    if (signedValue < 0) return "saida";
    if (signedValue > 0) return "entrada";
    const out = /PAGAMENTO|COMPRA|DEBITO|DEBITO|ENVIO|ENVIADO|TRANSFERENCIA ENVIADA|PIX ENVIADO|SAQUE|TARIFA|ANUIDADE|BOLETO PAGO|CARTAO/.test(d);
    const incoming = /RECEBIMENTO|CREDITO|PIX RECEBIDO|TRANSFERENCIA RECEBIDA|TED RECEBIDA|DEPOSITO|ESTORNO|CASHBACK|RENDIMENTO|SALARIO/.test(d);
    if (out && !incoming) return "saida";
    if (incoming && !out) return "entrada";
    return "revisar";
  }

  function extractRows(text, bank) {
    const lines = String(text || "").replace(/\u00a0/g, " ").split(/\r?\n/)
      .map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
    const rows = [];
    const dateAtStart = /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3}\s+\d{4})\s+(.+)$/;
    const dateAnywhere = /(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/;
    const amountPattern = /(?:R\$\s*)?-?\d{1,3}(?:\.\d{3})*,\d{2}|(?:R\$\s*)?-?\d+,\d{2}/g;
    let pending = null;

    function flush() {
      if (!pending) return;
      const line = pending.text;
      const dateMatch = line.match(dateAtStart) || line.match(dateAnywhere);
      if (!dateMatch) { pending = null; return; }
      const date = parseDate(dateMatch[1]);
      if (!date) { pending = null; return; }
      const amounts = [...line.matchAll(amountPattern)].map(m => ({ raw: m[0], index: m.index }));
      if (!amounts.length) { pending = null; return; }

      // O último valor costuma ser o valor da movimentação; saldo posterior é descartado
      // quando o extrato apresenta colunas de valor e saldo.
      let chosen = amounts[amounts.length - 1];
      if (amounts.length >= 2) chosen = amounts[amounts.length - 2];
      const money = parseMoney(chosen.raw);
      if (money === null || money === 0) { pending = null; return; }

      let description = line.slice(dateMatch.index + dateMatch[0].length, chosen.index).trim();
      description = description.replace(/[|;•·]+/g, " ").replace(/\s+/g, " ").trim();
      if (!description) description = "Movimentação bancária";
      const before = line.slice(0, chosen.index);
      const after = line.slice(chosen.index + chosen.raw.length);
      const negative = /-\s*$/.test(chosen.raw) || /\b(D|DEBITO|SAIDA)\b/.test(normalize(before + " " + after));
      const positive = /\b(C|CREDITO|ENTRADA)\b/.test(normalize(before + " " + after));
      const signed = negative ? -Math.abs(money) : positive ? Math.abs(money) : money;
      const type = inferType(description, signed, bank, line);
      rows.push({
        date, description, amount: Math.abs(money), type,
        bank: bank.name, raw: line, confidence: type === "revisar" ? "baixa" : "média"
      });
      pending = null;
    }

    for (const line of lines) {
      if (dateAtStart.test(line) || dateAnywhere.test(line)) {
        flush();
        pending = { text: line };
      } else if (pending && !/SALDO ANTERIOR|SALDO DO DIA|SALDO DISPONIVEL|EXTRATO|PAGINA|CNPJ|AGENCIA|CONTA/.test(normalize(line))) {
        pending.text += " " + line;
      }
    }
    flush();

    const seen = new Set();
    return rows.filter(row => {
      const key = [row.date, normalize(row.description), row.amount.toFixed(2), row.type].join("|");
      if (seen.has(key)) return false;
      seen.add(key); return true;
    });
  }

  async function loadPdfJs() {
    if (global.pdfjsLib) return global.pdfjsLib;
    if (global.__usGuriPdfJsPromise) return global.__usGuriPdfJsPromise;
    global.__usGuriPdfJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => {
        if (!global.pdfjsLib) return reject(new Error("Não foi possível carregar o leitor de PDF."));
        global.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(global.pdfjsLib);
      };
      script.onerror = () => reject(new Error("Falha ao carregar a biblioteca de leitura de PDF. Verifique sua conexão."));
      document.head.appendChild(script);
    });
    return global.__usGuriPdfJsPromise;
  }

  async function readPDF(file) {
    if (!file || file.type !== "application/pdf" && !/\.pdf$/i.test(file.name || ""))
      throw new Error("Selecione um arquivo PDF válido.");
    if (file.size > 25 * 1024 * 1024) throw new Error("O PDF ultrapassa o limite de 25 MB.");
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    let fullText = "";
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      const items = content.items || [];
      let pageText = "";
      let lastY = null;
      for (const item of items) {
        if (!item.str) continue;
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) pageText += "\n";
        else if (pageText && !pageText.endsWith("\n")) pageText += " ";
        pageText += item.str;
        lastY = y;
      }
      fullText += pageText + "\n";
    }
    const bank = detectBank(fullText);
    const transactions = extractRows(fullText, bank);
    const warnings = [];
    if (bank.id === "desconhecido") warnings.push("Não identificamos o banco com segurança. Confira o documento.");
    if (!transactions.length) warnings.push("Não encontramos lançamentos em texto. O PDF pode ser escaneado ou usar um layout ainda não reconhecido.");
    if (transactions.some(x => x.type === "revisar")) warnings.push("Há lançamentos cuja direção (entrada/saída) precisa de conferência.");
    return {
      bank, fileName: file.name, pageCount: pdf.numPages,
      transactions, warnings,
      totals: transactions.reduce((a, t) => {
        if (t.type === "entrada") a.income += t.amount;
        else if (t.type === "saida") a.expense += t.amount;
        else a.review += 1;
        return a;
      }, { income: 0, expense: 0, review: 0 }),
      extractedText: fullText
    };
  }

  global.USGuriStatementParser = { readPDF, detectBank, parseDate, parseMoney, extractRows };
})(window);
