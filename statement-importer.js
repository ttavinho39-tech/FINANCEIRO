/**
 * Guri Finanças — leitor único de extratos (PDF já convertido em texto, CSV e OFX).
 * Funciona no navegador (window.GuriImporter) e no Node (require) para testes.
 * Bancos: Inter, Mercado Pago, PicPay, Itaú, Bradesco, Nubank.
 * Nada é enviado a servidores: tudo roda localmente.
 *
 * Tipos de lançamento seguem o app: "e" = entrada, "g" = gasto/saída, "?" = revisar.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GuriImporter = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var CATS = ["Alimentação", "Transporte", "Moradia", "Saúde", "Lazer", "Educação", "Outros"];
  var MONTHS = { JAN: 1, FEV: 2, MAR: 3, ABR: 4, MAI: 5, JUN: 6, JUL: 7, AGO: 8, SET: 9, OUT: 10, NOV: 11, DEZ: 12 };
  var MONTHS_LONG = { JANEIRO: 1, FEVEREIRO: 2, MARCO: 3, ABRIL: 4, MAIO: 5, JUNHO: 6, JULHO: 7, AGOSTO: 8, SETEMBRO: 9, OUTUBRO: 10, NOVEMBRO: 11, DEZEMBRO: 12 };

  var BANKS = [
    { id: "inter", name: "Inter", keys: ["BANCO INTER", "INTER S.A", "CONTA DIGITAL INTER", "INTER MEDIUM"] },
    { id: "mercado-pago", name: "Mercado Pago", keys: ["MERCADO PAGO", "MERCADOPAGO", "MERCADO LIVRE"] },
    { id: "picpay", name: "PicPay", keys: ["PICPAY"] },
    { id: "itau", name: "Itaú", keys: ["ITAU", "ITAU UNIBANCO"] },
    { id: "bradesco", name: "Bradesco", keys: ["BRADESCO"] },
    { id: "nubank", name: "Nubank", keys: ["NUBANK", "NU PAGAMENTOS", "NU FINANCEIRA"] }
  ];

  function pad(n) { return String(n).padStart(2, "0"); }

  function normalize(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim().toUpperCase();
  }

  // ---------- Banco ----------
  function detectBank(text, fileName) {
    var src = normalize(text) + " " + normalize(fileName);
    var best = null;
    BANKS.forEach(function (b) {
      var hits = b.keys.reduce(function (n, k) { return n + (src.indexOf(normalize(k)) >= 0 ? 1 : 0); }, 0);
      if (hits && (!best || hits > best.hits)) best = { id: b.id, name: b.name, hits: hits };
    });
    return best ? { id: best.id, name: best.name } : { id: "desconhecido", name: "" };
  }

  // ---------- Datas (padrão brasileiro) ----------
  function validYMD(y, m, d) {
    var dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }
  function ymd(y, m, d) { return validYMD(y, m, d) ? y + "-" + pad(m) + "-" + pad(d) : ""; }

  /** Converte uma data isolada. defaultYear é usado quando o texto traz só dia/mês. */
  function parseDate(raw, defaultYear) {
    var s = String(raw == null ? "" : raw).trim(), m;
    if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) return ymd(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/))) return ymd(+m[3], +m[2], +m[1]);
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2})\b/))) return ymd(2000 + +m[3], +m[2], +m[1]);
    if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})$/)) && defaultYear) return ymd(+defaultYear, +m[2], +m[1]);
    var n = normalize(s);
    if ((m = n.match(/^(\d{1,2}) (?:DE )?([A-Z]{3})\.? (?:DE )?(\d{4})$/)) && MONTHS[m[2]]) return ymd(+m[3], MONTHS[m[2]], +m[1]);
    if ((m = n.match(/^(\d{1,2}) (?:DE )?([A-Z]{3})\.?$/)) && MONTHS[m[2]] && defaultYear) return ymd(+defaultYear, MONTHS[m[2]], +m[1]);
    if ((m = n.match(/^(\d{1,2}) DE ([A-Z]+) DE (\d{4})$/)) && MONTHS_LONG[m[2]]) return ymd(+m[3], MONTHS_LONG[m[2]], +m[1]);
    return "";
  }

  // ---------- Valores em reais ----------
  /** Retorna número com sinal ou null. Aceita "1.234,56", "-R$ 10,00", "(10,00)", "10,00-", "10,00 D". */
  function parseMoney(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s || /^(--|—|n\/?a)$/i.test(s)) return null;
    var neg = /^\(.*\)$/.test(s) || /^[-−–]/.test(s) || /[-−–]\s*$/.test(s) || /^R\$\s*[-−–]/i.test(s) || /\b(D|DEB|DEBITO|SAIDA)\s*$/i.test(s);
    s = s.replace(/[()]/g, "").replace(/R\$\s*/gi, "").replace(/\s/g, "").replace(/[^\d,.]/g, "");
    if (!/\d/.test(s)) return null;
    if (s.indexOf(",") >= 0 && s.indexOf(".") >= 0) {
      s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    } else if (s.indexOf(",") >= 0) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if ((s.match(/\./g) || []).length > 1) {
      s = s.replace(/\./g, "");
    }
    var n = Number(s);
    if (!isFinite(n)) return null;
    return neg ? -Math.abs(n) : n;
  }

  // ---------- Categorias ----------
  function smartCategory(description) {
    var d = normalize(description).toLowerCase();
    if (/mercado|supermerc|padaria|restaurante|lanch|ifood|comida|acougue|hortifruti|pizz|burger|cafe|sorvet|açai|acai/.test(d)) return "Alimentação";
    if (/\buber\b|\b99\b|combust|gasolina|etanol|posto|onibus|transporte|estacion|pedagio|sem parar|moto\b|carro|bilhete unico/.test(d)) return "Transporte";
    if (/aluguel|condominio|\bagua\b|energia|\bluz\b|internet|telefone|\bgas\b|enel|sabesp|claro|vivo|tim\b|oi\b/.test(d)) return "Moradia";
    if (/farmacia|drogaria|medic|hospital|consulta|dent|saude|exame|plano de saude/.test(d)) return "Saúde";
    if (/cinema|netflix|spotify|jogo|steam|playstation|\bps5\b|lazer|\bbar\b|show|ingresso|disney|prime video|youtube/.test(d)) return "Lazer";
    if (/curso|escola|faculdade|livro|senai|educacao|mensalidade esc/.test(d)) return "Educação";
    return "Outros";
  }

  // ---------- Direção (entrada/saída) ----------
  var RE_IN = /\b(CREDITO|RECEBID[OA]|RECEBIMENTO|PIX RECEBIDO|TRANSFERENCIA RECEBIDA|TED RECEBIDA|DOC RECEBIDO|DEPOSITO|ESTORNO|CASHBACK|RENDIMENTOS?|SALARIO|REEMBOLSO|DEVOLUCAO|DINHEIRO RETIRADO)\b/;
  var RE_OUT = /\b(DEBITO|COMPRA|PAGAMENTO|PAGTO|PAGO|ENVIAD[OA]|ENVIO|PIX ENVIADO|PIX REALIZADO|TRANSFERENCIA ENVIADA|SAQUE|TARIFA|ANUIDADE|BOLETO|FATURA|TED ENVIADA|DINHEIRO RESERVADO)\b/;

  function directionFromText(txt) {
    var d = normalize(txt);
    if (/\b(REEMBOLSO|ESTORNO|CASHBACK)\b/.test(d)) return "e";
    var i = RE_IN.test(d), o = RE_OUT.test(d);
    if (i && !o) return "e";
    if (o && !i) return "g";
    return "";
  }

  var RE_INTERNAL = /(COFRINHO|DINHEIRO RESERVADO|DINHEIRO RETIRADO|RESGATE RDB|APLICACAO RDB|APLICACAO AUTOMATICA|RESGATE AUTOMATICO|CAIXINHA|MEUS OBJETIVOS)/;

  function makeRow(o) {
    var desc = String(o.desc || "").replace(/\s+/g, " ").trim().slice(0, 120) || "Movimentação bancária";
    var type = o.type || "?";
    var normalizedDesc = normalize(desc), note = "";
    if (/\bPAGAMENTO DE FATURA\b.*\bCARTAO\b/.test(normalizedDesc)) note = "Fatura de cartão: pode duplicar compras já lançadas no cartão; confira antes de importar.";
    else if (/^SAQUE\b/.test(normalizedDesc)) note = "Saque em dinheiro: confirme se deve contar como gasto final.";
    else if (/\bPARCELA\b.*\bEMPRESTIMO/.test(normalizedDesc)) note = "Parcela de empréstimo: confira se deve contar como despesa.";
    var row = {
      date: o.date, desc: desc, amount: Math.round(Math.abs(o.amount) * 100) / 100,
      type: type, cat: type === "e" ? "Entrada" : smartCategory(desc),
      bank: o.bank || "", source: o.source || "", raw: o.raw || "",
      review: type === "?" || !!note, note: note, internal: RE_INTERNAL.test(normalizedDesc), duplicate: false
    };
    return row;
  }

  // ---------- OFX ----------
  function parseOFX(text, ctx) {
    var rows = [], rejected = [];
    var blocks = String(text).match(/<STMTTRN>[\s\S]*?(?=<STMTTRN>|<\/BANKTRANLIST>|<\/STMTTRN>|$)/gi) || [];
    blocks.forEach(function (b, i) {
      function tag(n) { var m = b.match(new RegExp("<" + n + ">([^<\\r\\n]+)", "i")); return m ? m[1].trim() : ""; }
      var amount = parseMoney(tag("TRNAMT").replace(",", ".").replace(/^(-?\d+)\.(\d{3})\.(\d{2})$/, "$1$2.$3"));
      var rawAmt = tag("TRNAMT");
      // OFX usa ponto decimal ("-35.90"); parseMoney trataria "35.90" como milhar, então tratamos aqui.
      var n = Number(String(rawAmt).replace(",", "."));
      if (isFinite(n) && rawAmt) amount = n;
      var d = tag("DTPOSTED").slice(0, 8);
      var date = parseDate(d.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"));
      var desc = tag("MEMO") || tag("NAME") || tag("TRNTYPE");
      if (!date) { rejected.push({ line: i + 1, text: b.slice(0, 80), reason: "Data inválida ou ausente (DTPOSTED)." }); return; }
      if (amount === null || amount === 0 || !isFinite(amount)) { rejected.push({ line: i + 1, text: b.slice(0, 80), reason: "Valor ausente ou zero (TRNAMT)." }); return; }
      rows.push(makeRow({ date: date, desc: desc, amount: amount, type: amount > 0 ? "e" : "g", bank: ctx.bank.name, source: "OFX", raw: b.replace(/\s+/g, " ").slice(0, 160) }));
    });
    return { rows: rows, rejected: rejected };
  }

  // ---------- CSV ----------
  // ---------- CSV (base robusta adaptada do Tally, MIT) ----------
  function parseCSVMatrix(text) {
    var normalized = String(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var sep = normalized.match(/^sep=([,;\t])\n/i);
    if (sep) normalized = normalized.slice(sep[0].length);
    normalized = normalized.replace(/^(?:[ \t]*\n)+/, "");
    var delimiter = sep ? sep[1] : ",";
    if (!sep) {
      // Ignora títulos/linhas introdutórias: escolhe a primeira linha com maior
      // quantidade de separadores fora de aspas entre as primeiras 20 linhas.
      var lines = normalized.split("\n").slice(0, 20), bestCount = -1;
      lines.forEach(function(line) {
        var counts = { ",": 0, ";": 0, "\t": 0 }, quoted = false;
        for (var d = 0; d < line.length; d++) {
          var ch = line[d];
          if (ch === '"') { if (quoted && line[d + 1] === '"') d++; else quoted = !quoted; }
          else if (!quoted && Object.prototype.hasOwnProperty.call(counts, ch)) counts[ch]++;
        }
        var candidate = Object.keys(counts).sort(function(a,b){return counts[b]-counts[a];})[0];
        if (counts[candidate] > bestCount) { bestCount = counts[candidate]; delimiter = candidate; }
      });
    }
    var matrix = [], row = [], cell = "", inQuotes = false, closedQuote = false;
    function finishCell() { row.push(cell.trim()); cell = ""; closedQuote = false; }
    function finishRow() { finishCell(); if (row.some(function(v){return v.trim() !== "";})) matrix.push(row); row = []; }
    for (var i = 0; i < normalized.length; i++) {
      var c = normalized[i];
      if (inQuotes) {
        if (c === '"') {
          if (normalized[i + 1] === '"') { cell += '"'; i++; }
          else { inQuotes = false; closedQuote = true; }
        } else cell += c;
      } else if (c === delimiter) finishCell();
      else if (c === "\n") finishRow();
      else if (closedQuote) { if (!/[ \t]/.test(c)) throw new Error("Texto inesperado após campo CSV entre aspas."); }
      else if (c === '"') { if (cell.trim() !== "") throw new Error("Aspas inesperadas em campo CSV."); cell = ""; inQuotes = true; }
      else cell += c;
    }
    if (inQuotes) throw new Error("O CSV contém campo entre aspas não fechado.");
    if (cell !== "" || row.length || closedQuote) finishRow();
    return matrix;
  }
  function csvCells(line, d) {
    var matrix = parseCSVMatrix(line);
    return matrix[0] || [];
  }
  function hdr(v) { return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, ""); }

  // CSV pode usar decimal brasileiro (1.234,56) ou decimal internacional (1234.56).
  // Não aceita prefixos numéricos parciais nem transforma valores malformados em lançamentos.
  function parseCSVMoney(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s || /^(--|—|n\/?a)$/i.test(s)) return null;
    var neg = /^\(.*\)$/.test(s) || /^[-−–]/.test(s) || /[-−–]\s*$/.test(s) || /\b(D|DEB|DEBITO|SAIDA)\s*$/i.test(s);
    s = s.replace(/[()]/g, "").replace(/R\$\s*/gi, "").replace(/\s/g, "").replace(/[^\d,.]/g, "");
    if (!/\d/.test(s)) return null;
    if (s.indexOf(",") >= 0 && s.indexOf(".") >= 0) {
      s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    } else if (s.indexOf(",") >= 0) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if ((s.match(/\./g) || []).length > 1) {
      var parts = s.split(".");
      if (!parts.slice(1).every(function(p){return p.length === 3;})) return null;
      s = parts.join("");
    } else if (s.indexOf(".") >= 0) {
      var p = s.split(".");
      if (p[1].length === 3 && p[0].length <= 3) s = p.join("");
    }
    var n = Number(s);
    if (!isFinite(n)) return null;
    return neg ? -Math.abs(n) : n;
  }

  function parseCSV(text, ctx) {
    var rows = [], rejected = [], warnings = [], matrix;
    try { matrix = parseCSVMatrix(text); }
    catch (err) { return { rows: rows, rejected: rejected, warnings: ["CSV inválido: " + err.message] }; }
    if (matrix.length < 2) return { rows: rows, rejected: rejected, warnings: ["O CSV está vazio ou só tem uma linha."] };
    var headerRow = -1, H = [];
    for (var h = 0; h < Math.min(matrix.length, 20); h++) {
      var cand = matrix[h].map(hdr);
      var hasDate = cand.some(function(x){return /data|date/.test(x);});
      var hasAmt = cand.some(function(x){return /valor|value|amount|settlementnet|credito|debito|credit|debit|entrada|saida/.test(x);});
      if (hasDate && hasAmt) { headerRow = h; H = cand; break; }
    }
    if (headerRow < 0) return { rows: rows, rejected: rejected, warnings: ["Não encontrei cabeçalho com colunas de data e valor nas primeiras 20 linhas."], diagnostic: matrix.slice(0,5).map(function(r){return r.join(" | ").slice(0,100);}) };
    function idx(names, pats) {
      for (var i=0;i<names.length;i++){var n=H.indexOf(names[i]);if(n>=0)return n;}
      for (var j=0;j<H.length;j++) if(pats.some(function(re){return re.test(H[j]);})) return j;
      return -1;
    }
    var iDate=idx(["data","date","datamovimento","datatransacao","datahora","posteddate","createdat","settlementdate"],[/data/,/date/]);
    var iDesc=idx(["descricao","historico","description","memo","lancamento","estabelecimento","title","name","detalhes","detalhe","counterpartyname"],[/descri/,/histor/,/memo/,/title/,/estabel/,/lancament/]);
    var iVal=idx(["valor","value","amount","valordocumento","valorliquido","settlementnetamount","netamount","valortransacao"],[/^valor/,/amount/]);
    var iType=idx(["tipo","type","natureza","operacao","tipotransacao","transactiontype","direction"],[/^tipo/,/natureza/,/operacao/]);
    var iStat=idx(["status","situacao"],[/status/,/situacao/]);
    var iCred=idx(["credito","credit","entrada","valorcredito","creditoreais"],[/^credito/,/^entrada/]);
    var iDeb=idx(["debito","debit","saida","valordebito","debitoreais"],[/^debito/,/^saida/]);
    var iSaldo=H.map(function(x,k){return /saldo|balance/.test(x)?k:-1;}).filter(function(k){return k>=0;});
    if(iDate<0)return {rows:rows,rejected:rejected,warnings:["Cabeçalho encontrado, mas sem coluna de data reconhecível."]};
    if(iVal<0&&iCred<0&&iDeb<0)return {rows:rows,rejected:rejected,warnings:["Cabeçalho encontrado, mas sem coluna de valor/crédito/débito reconhecível."]};
    if(iSaldo.indexOf(iVal)>=0)iVal=-1;
    matrix.slice(headerRow+1).forEach(function(c,k){
      var lineNo=headerRow+2+k, first=String(c[iDate]||"").trim(), rawLine=c.join(" | ");
      if(c.length!==H.length){rejected.push({line:lineNo,text:rawLine.slice(0,80),reason:"Quantidade de colunas diferente do cabeçalho."});return;}
      var date=parseDate(first,ctx.year);
      if(!date){if(/saldo|total/i.test(normalize(rawLine))||c.filter(Boolean).length<2)return;rejected.push({line:lineNo,text:rawLine.slice(0,80),reason:"Data não reconhecida: \""+first.slice(0,20)+"\"."});return;}
      var status=iStat>=0?normalize(c[iStat]):"";
      if(/CANCELAD|RECUSAD|REJEITAD|PENDENTE|EM ANALISE|ESTORNAD|VOID|CANCELED|CANCELLED|REJECTED|PENDING/.test(status)){rejected.push({line:lineNo,text:rawLine.slice(0,80),reason:"Status \""+status.toLowerCase()+"\" (não concluído)."});return;}
      var amount=null;
      if(iCred>=0||iDeb>=0){
        var cr=iCred>=0?parseCSVMoney(c[iCred]):null, db=iDeb>=0?parseCSVMoney(c[iDeb]):null;
        if(cr!==null&&cr!==0&&(!db||db===0))amount=Math.abs(cr);
        else if(db!==null&&db!==0&&(!cr||cr===0))amount=-Math.abs(db);
      }
      if(amount===null&&iVal>=0)amount=parseCSVMoney(c[iVal]);
      if(amount===null||amount===0){rejected.push({line:lineNo,text:rawLine.slice(0,80),reason:"Valor ausente, zero ou ilegível."});return;}
      var desc=iDesc>=0?c[iDesc]:"";
      if(!desc)desc=c.filter(function(v,i2){return i2!==iDate&&i2!==iVal&&i2!==iCred&&i2!==iDeb&&iSaldo.indexOf(i2)<0&&String(v||"").trim();}).slice(0,2).join(" · ");
      var typeText=iType>=0?c[iType]:"", dir=directionFromText(typeText+" "+desc);
      var type=amount<0?"g":"e";
      if(amount>0&&iCred<0&&iDeb<0){if(dir)type=dir;else if(/^D(EBITO)?$/i.test(normalize(typeText)))type="g";}
      rows.push(makeRow({date:date,desc:desc,amount:amount,type:type,bank:ctx.bank.name,source:"CSV",raw:rawLine.slice(0,160)}));
    });
    return {rows:rows,rejected:rejected,warnings:warnings};
  }

  // ---------- PDF Mercado Pago (linhas de descrição podem vir antes da data) ----------
  function parseMercadoPagoPdf(text, ctx) {
    var rows = [], rejected = [];
    var lines = String(text).replace(/\u00a0/g, " ").split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, " ").trim(); });
    var idRe = /\b\d{10,16}\b/;
    var dateRe = /\b\d{2}[-/]\d{2}[-/]\d{4}\b/;
    var moneyRe = /(?:[-−–]\s*)?(?:R\$\s*)?(?:[-−–]\s*)?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?|(?:[-−–]\s*)?(?:R\$\s*)?\d+,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?/g;
    var moneyLineRe = /(?:[-−–]\s*)?(?:R\$\s*)?(?:[-−–]\s*)?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?|(?:[-−–]\s*)?(?:R\$\s*)?\d+,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?/;
    var prefixRe = /^(PIX|PAGAMENTO|TRANSFER[EÊ]NCIA|RENDIMENTOS?|DINHEIRO|SAQUE|CUSTO|REEMBOLSO|ESTORNO|DEP[ÓO]SITO|TED|DOC|COMPRA|TARIFA|CR[EÉ]DITO|D[EÉ]BITO)\b/i;
    function cleanLine(s) {
      return String(s || "").replace(dateRe, " ").replace(idRe, " ").replace(moneyRe, " ").replace(/\s+/g, " ").trim();
    }
    lines.forEach(function (line, i) {
      var id = line.match(idRe);
      if (!id) return;
      var amounts = line.match(moneyRe) || [];
      if (!amounts.length) return;
      var dateMatch = line.match(dateRe), date = dateMatch ? parseDate(dateMatch[0]) : "";
      if (!date) {
        // Só usa data vizinha quando não há outra transação entre ela e esta linha.
        for (var distance = 1; distance <= 2 && !date; distance++) {
          var before = i - distance, after = i + distance;
          if (before >= 0 && !idRe.test(lines[before])) {
            var bm = lines[before].match(dateRe);
            if (bm) date = parseDate(bm[0]);
          }
          if (!date && after < lines.length && !idRe.test(lines[after])) {
            var am = lines[after].match(dateRe);
            if (am) date = parseDate(am[0]);
          }
        }
      }
      if (!date) {
        rejected.push({ line: i + 1, text: line.slice(0, 100), reason: "Não encontrei a data desta movimentação." });
        return;
      }
      var parts = [];
      if (i > 0 && prefixRe.test(lines[i - 1])) parts.push(lines[i - 1]);
      var middle = cleanLine(line);
      if (middle) parts.push(middle);
      if (i + 1 < lines.length && !idRe.test(lines[i + 1]) && !dateRe.test(lines[i + 1]) &&
          !moneyLineRe.test(lines[i + 1]) && !prefixRe.test(lines[i + 1]) &&
          !/^(?:\d+\s*\/\s*\d+|data\s+descri|saldo|total|extrato|página|pagina|data de geração)/i.test(lines[i + 1])) {
        parts.push(lines[i + 1]);
      }
      var desc = parts.join(" ").replace(/\s+/g, " ").trim();
      if (!desc) desc = "Movimentação Mercado Pago";
      var amount = parseMoney(amounts[0]);
      if (amount === null || amount === 0) {
        rejected.push({ line: i + 1, text: line.slice(0, 100), reason: "Valor da movimentação ausente, zero ou ilegível." });
        return;
      }
      // No extrato Mercado Pago, o sinal do campo Valor define a natureza da movimentação.
      // O saldo acumulado é a segunda quantia da linha e não participa desta classificação.
      var type = amount < 0 ? "g" : "e";
      rows.push(makeRow({ date: date, desc: desc, amount: amount, type: type, bank: ctx.bank.name, source: "PDF", raw: line.slice(0, 180) }));
    });
    return { rows: rows, rejected: rejected };
  }

  // ---------- Texto de PDF ----------
  var RE_MONEY = /(?:[-−–]\s*)?(?:R\$\s*)?(?:[-−–]\s*)?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?|(?:[-−–]\s*)?(?:R\$\s*)?\d+,\d{2}(?:\s*[-−–])?(?:\s+[DC]\b)?/g;
  var RE_DATE_START = /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}|\d{1,2} (?:DE )?[A-Za-zçÇ]{3,9}\.? (?:DE )?\d{4}|\d{1,2} [A-Za-z]{3}\b)(?=\s|$)\s*(.*)$/i;
  var RE_SKIP = /^(SALDO (ANTERIOR|DO DIA|FINAL|INICIAL|DISPONIVEL|TOTAL|BLOQUEADO)|TOTAL (DE )?(ENTRADAS|SAIDAS|CREDITOS|DEBITOS)|EXTRATO|PAGINA|AGENCIA|CONTA:|CNPJ|CPF|DATA DESCRICAO|DATA HISTORICO|DATA LANCAMENTO|VALOR SALDO|ID DA OPERACAO|DATA DO LANCAMENTO)/;

  function periodYear(text) {
    var m = String(text).match(/\b\d{1,2}\/\d{1,2}\/(\d{4})\b/) || String(text).match(/\b\d{1,2} (?:DE )?[A-Za-zçÇ]{3,9} (?:DE )?(\d{4})\b/i);
    return m ? +m[1] : null;
  }

  function parseStatementText(text, ctx) {
    var rows = [], rejected = [], warnings = [];
    var lines = String(text).replace(/\u00a0/g, " ").split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(Boolean);
    var year = ctx.year || periodYear(text) || new Date().getFullYear();
    var usedDefaultYear = !ctx.year && !periodYear(text);
    var blocks = [], cur = null, headerDate = "";

    lines.forEach(function (line, i) {
      var N = normalize(line);
      var dm = line.match(RE_DATE_START);
      // Cabeçalho de dia (Inter/Nubank): data sozinha ou com "Saldo do dia"; as movimentações vêm sem data.
      if (dm && parseDate(dm[1], year) && (!dm[2] || /^SALDO/.test(normalize(dm[2])))) {
        if (cur) blocks.push(cur); cur = null; headerDate = parseDate(dm[1], year); return;
      }
      if (dm && parseDate(dm[1], year)) {
        if (cur) blocks.push(cur);
        cur = { date: parseDate(dm[1], year), parts: [dm[2]], line: i + 1 };
        headerDate = cur.date;
        return;
      }
      if (RE_SKIP.test(N)) { return; }
      if (cur) { cur.parts.push(line); return; }
      // Linha sem data própria, mas com valor, dentro de um dia com cabeçalho (layout Inter/Nubank)
      if (headerDate && (line.match(RE_MONEY) || []).length) { blocks.push({ date: headerDate, parts: [line], line: i + 1 }); }
    });
    if (cur) blocks.push(cur);

    blocks.forEach(function (b) {
      var joined = b.parts.join(" ").replace(/\s+/g, " ").trim();
      var N = normalize(joined);
      if (/^SALDO (ANTERIOR|DO DIA|FINAL|INICIAL|DISPONIVEL)/.test(N) || /^(TOTAL|SALDO)\b/.test(N)) return; // linhas de saldo não são lançamentos
      var ms = joined.match(RE_MONEY) || [];
      if (!ms.length) { rejected.push({ line: b.line, text: joined.slice(0, 80), reason: "Linha com data mas sem valor em reais." }); return; }
      // Com 2+ valores, o último costuma ser o saldo após a operação.
      var rawAmt = ms.length >= 2 ? ms[ms.length - 2] : ms[0];
      var signed = parseMoney(rawAmt);
      if (signed === null || signed === 0) { rejected.push({ line: b.line, text: joined.slice(0, 80), reason: "Valor zero ou ilegível." }); return; }
      var explicitNeg = signed < 0;
      var desc = joined.replace(RE_MONEY, " ").replace(/\b\d{9,20}\b/g, " ").replace(/\s+/g, " ").replace(/^[-–:|]\s*/, "").trim();
      var dir = directionFromText(joined);
      var type;
      if (explicitNeg) type = "g";
      else if (/\s[C]$/i.test(rawAmt.trim())) type = "e";
      else if (dir) type = dir;
      else type = "?";
      var row = makeRow({ date: b.date, desc: desc, amount: signed, type: type, bank: ctx.bank.name, source: "PDF", raw: joined.slice(0, 160) });
      if (ms.length >= 3) { row.review = true; row.note = "Mais de dois valores na linha; confira qual é o valor da movimentação."; }
      rows.push(row);
    });
    if (usedDefaultYear && rows.some(function (r) { return true; })) warnings.push("O extrato não informa o ano; usei " + year + ". Confira as datas na prévia.");
    return { rows: rows, rejected: rejected, warnings: warnings };
  }

  // ---------- Entrada principal ----------
  /**
   * parseStatement(text, fileName, opts) -> { bank, format, rows, rejected, warnings, stats, diagnostic }
   * opts.year: ano padrão para datas sem ano.
   */
  function parseStatement(text, fileName, opts) {
    opts = opts || {};
    fileName = fileName || "";
    var src = String(text == null ? "" : text);
    var bank = detectBank(src.slice(0, 6000), fileName);
    var ctx = { bank: bank, year: opts.year || null };
    var format = /\.ofx$/i.test(fileName) || /<OFX[\s>]/i.test(src) ? "OFX" : /\.csv$/i.test(fileName) || (/\.txt$/i.test(fileName) && /[;,\t]/.test(src.split(/\r?\n/)[0] || "") && !/^\s*\d{1,2}[\/.-]\d{1,2}/.test(src)) ? "CSV" : "PDF";
    if (format === "PDF" && /\.pdf$/i.test(fileName) === false && /^[^\n]*(data|date)[^\n]*[;\t][^\n]*(valor|amount)/i.test(src)) format = "CSV";

    var res;
    if (!src.trim()) res = { rows: [], rejected: [], warnings: ["O arquivo está vazio."] };
    else if (format === "OFX") res = parseOFX(src, ctx);
    else if (format === "CSV") res = parseCSV(src, ctx);
    else if (bank.id === "mercado-pago") res = parseMercadoPagoPdf(src, ctx);
    else res = parseStatementText(src, ctx);

    var warnings = (res.warnings || []).slice();
    if (bank.id === "desconhecido") warnings.push("Não consegui identificar o banco pelo conteúdo ou nome do arquivo; o formato genérico foi usado.");
    if (!res.rows.length) {
      var why = res.rejected.length
        ? "Encontrei " + res.rejected.length + " linha(s), mas todas foram recusadas. Exemplo: " + res.rejected[0].reason
        : format === "PDF"
          ? "Não encontrei linhas com data e valor. O PDF pode ser escaneado, protegido ou ter um layout ainda não suportado. Prefira baixar o extrato em OFX ou CSV."
          : "Não encontrei movimentações válidas no arquivo.";
      warnings.push(why);
    }
    // Mercado Pago: validar lançamentos contra os totais oficiais do cabeçalho.
    // "Valor" é a movimentação; "Saldo" é acumulado e não deve virar lançamento.
    if (bank.id === "mercado-pago" && format === "PDF") {
      var summaryIn = src.match(/Entradas\s*:\s*R\$\s*([\d.]+,\d{2})/i);
      var summaryOut = src.match(/Sa[ií]das\s*:\s*R\$\s*[-−–]?\s*([\d.]+,\d{2})/i);
      var sumIn = res.rows.filter(function (r) { return r.type === "e"; }).reduce(function (s, r) { return s + Math.abs(r.amount); }, 0);
      var sumOut = res.rows.filter(function (r) { return r.type === "g"; }).reduce(function (s, r) { return s + Math.abs(r.amount); }, 0);
      function cents(v) { var n = parseMoney(v); return n === null ? 0 : Math.round(Math.abs(n) * 100); }
      if (summaryIn && cents(summaryIn[1]) !== Math.round(sumIn * 100)) warnings.push("Conferência Mercado Pago: entradas extraídas (" + sumIn.toFixed(2) + ") não batem com o total oficial (" + summaryIn[1] + "). Revise a prévia antes de importar.");
      if (summaryOut && cents(summaryOut[1]) !== Math.round(sumOut * 100)) warnings.push("Conferência Mercado Pago: saídas extraídas (" + sumOut.toFixed(2) + ") não batem com o total oficial (" + summaryOut[1] + "). Revise a prévia antes de importar.");
      if (summaryIn && summaryOut && !warnings.some(function (w) { return /Conferência Mercado Pago/.test(w); })) warnings.push("Conferência Mercado Pago OK: soma das movimentações extraídas bate com os totais oficiais do PDF.");
    }
    var review = res.rows.filter(function (r) { return r.review; }).length;
    if (review) warnings.push(review + " lançamento(s) precisam de conferência (direção entrada/saída ou valor).");
    var internal = res.rows.filter(function (r) { return r.internal; }).length;
    if (internal) warnings.push(internal + " movimentação(ões) entre contas/cofrinhos foram identificadas como transferências internas e serão incluídas nos totais de movimentação.");

    return {
      bank: bank, format: format, rows: res.rows, rejected: res.rejected || [], warnings: warnings,
      diagnostic: res.diagnostic || null,
      stats: { found: res.rows.length + (res.rejected || []).length, valid: res.rows.length, rejected: (res.rejected || []).length }
    };
  }

  // ---------- Duplicados ----------
  function keyOf(date, desc, type, amount) { return [date, normalize(desc), type, Number(amount).toFixed(2)].join("|"); }

  /**
   * markDuplicates(rows, existingTx): marca row.duplicate = true quando o lançamento já existe.
   * Compara por contagem: se já existem 2 lançamentos iguais, só os 2 primeiros iguais do arquivo são duplicados;
   * um terceiro idêntico no arquivo (ex.: dois cafés iguais no mesmo dia) é tratado como novo.
   */
  function markDuplicates(rows, existingTx) {
    var count = {};
    (existingTx || []).forEach(function (t) {
      if (!t) return;
      var k = keyOf(t.date, t.desc, t.type, t.val);
      count[k] = (count[k] || 0) + 1;
    });
    rows.forEach(function (r) {
      var k = keyOf(r.date, r.desc, r.type, r.amount);
      if (count[k] > 0) { r.duplicate = true; count[k]--; } else r.duplicate = false;
    });
    return rows;
  }

  /** Resumo para a mensagem final: encontrados, importados, ignorados (duplicados/desmarcados) e rejeitados. */
  function summarize(parsed, chosen) {
    var imported = chosen.length;
    var dup = parsed.rows.filter(function (r) { return r.duplicate; }).length;
    var skipped = parsed.rows.length - imported;
    return { found: parsed.stats.found, imported: imported, ignored: skipped, duplicates: dup, rejected: parsed.rejected.length };
  }

  return {
    CATS: CATS, normalize: normalize, detectBank: detectBank, parseDate: parseDate, parseMoney: parseMoney,
    smartCategory: smartCategory, parseStatement: parseStatement, parseOFX: parseOFX, parseCSV: parseCSV,
    parseStatementText: parseStatementText, markDuplicates: markDuplicates, summarize: summarize
  };
});
