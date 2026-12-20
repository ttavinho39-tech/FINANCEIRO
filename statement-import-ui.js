/**
 * Guri Finanças — interface de importação (prévia, edição, duplicados, desfazer, exclusão em lote).
 * Carregar DEPOIS do script principal e de statement-importer.js:
 *   <script src="statement-importer.js"></script>
 *   <script src="statement-import-ui.js"></script>
 * Usa globais já existentes no index.html: $, S, tx, save, render, sel, status, brl,
 * currentUser, activePerson, myPerson, extractPdfStatementText.
 * Não usa innerHTML com dados do usuário (somente textContent) para evitar XSS.
 */
(function () {
  "use strict";
  if (typeof GuriImporter === "undefined") { console.error("statement-importer.js não carregou."); return; }
  var G = GuriImporter;
  var MAX_ROWS = 2000;

  var css = document.createElement("style");
  css.textContent =
    ".gi-box{margin-top:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px}" +
    ".gi-box h3{margin:0 0 8px;font-size:15px}.gi-sum{font-size:13px;color:var(--muted);margin:4px 0 8px}" +
    ".gi-warn{font-size:13px;margin:4px 0;color:var(--ink)}.gi-list{max-height:55vh;overflow:auto;border-top:1px solid var(--line)}" +
    ".gi-row{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--line)}" +
    ".gi-row.off{opacity:.55}.gi-row input[type=text],.gi-row select{background:var(--raised);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit;min-width:0}" +
    ".gi-row .d{flex:1 1 150px}.gi-row .c{flex:0 1 130px}.gi-row .t{flex:0 1 96px}.gi-amt{font-variant-numeric:tabular-nums;font-weight:600;min-width:84px;text-align:right}" +
    ".gi-badge{font-size:11px;border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted)}" +
    ".gi-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.gi-actions button{cursor:pointer}" +
    ".gi-imp{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:13px}";
  document.head.appendChild(css);

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function money(v) { try { return (typeof brl !== "undefined" ? brl : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })).format(v); } catch (e) { return "R$ " + Number(v).toFixed(2); } }
  function fmtDate(d) { var a = String(d).split("-"); return a.length === 3 ? a[2] + "/" + a[1] + "/" + a[0] : d; }
  function canEdit() { return !!currentUser && activePerson === myPerson; }
  function msgEl() { return $("importMsg"); }
  function newId() { return "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // Bancos brasileiros costumam exportar CSV/OFX em Windows-1252; decodifica sem quebrar acentos.
  function readText(file) {
    return file.arrayBuffer().then(function (buf) {
      try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); }
      catch (e) { return new TextDecoder("windows-1252").decode(buf); }
    });
  }

  var host = h("div", "gi-box"); host.hidden = true;
  var hist = h("div", "gi-box");
  var manage = h("div", "gi-box");
  var integ = h("div", "gi-box");
  var body = $("importMsg") && $("importMsg").parentNode;
  if (!body) { console.error("Bloco de importação não encontrado."); return; }
  body.appendChild(host); body.appendChild(hist); body.appendChild(manage); body.appendChild(integ);

  // ---------- Prévia ----------
  var current = null; // { parsed, rows, file }

  function showPreview(parsed, fileName) {
    current = { parsed: parsed, file: fileName };
    var rows = parsed.rows;
    rows.forEach(function (r) { r.on = !r.duplicate && r.type !== "?"; });
    host.hidden = false; host.textContent = "";
    host.appendChild(h("h3", 0, "Prévia da importação" + (parsed.bank.name ? " · " + parsed.bank.name : "") + " · " + parsed.format));
    var sum = h("div", "gi-sum"); host.appendChild(sum);
    if (parsed.summary && parsed.summary.income != null) {
      host.appendChild(h("div", "gi-sum", "Entradas: " + money(Number(parsed.summary.income)) + " · Saídas: " + money(Math.abs(Number(parsed.summary.expense))) + " · Resultado: " + money(Number(parsed.summary.net))));
    }
    if (parsed.reconciliation) {
      host.appendChild(h("div", "gi-sum", "Conferência: " + (parsed.reconciliation.status || "indisponível") + " · " + (parsed.reconciliation.covered || 0) + "/" + (parsed.reconciliation.total || 0) + " movimentações verificadas"));
    }
    parsed.warnings.forEach(function (w) { host.appendChild(h("div", "gi-warn", "• " + w)); });
    if (parsed.rejected.length) {
      var det = h("details"); det.appendChild(h("summary", 0, parsed.rejected.length + " linha(s) recusada(s) — ver motivos"));
      parsed.rejected.slice(0, 50).forEach(function (r) { det.appendChild(h("div", "gi-warn", "Linha " + r.line + ": " + r.reason + (r.text ? " (" + r.text + ")" : ""))); });
      host.appendChild(det);
    }
    var accSel = h("select");
    (S.accounts || []).forEach(function (a) { var o = h("option", 0, a.name); o.value = a.id; accSel.appendChild(o); });
    var accWrap = h("label", "gi-sum", "Conta de destino: "); accWrap.appendChild(accSel); host.appendChild(accWrap);

    var list = h("div", "gi-list"); host.appendChild(list);
    var btn = h("button", "go"); var cancel = h("button", 0, "Cancelar"); var all = h("button", 0, "Marcar/desmarcar todos");

    function refresh() {
      var chosen = rows.filter(function (r) { return r.on; });
      var dups = rows.filter(function (r) { return r.duplicate; }).length;
      sum.textContent = parsed.stats.found + " encontrado(s) · " + rows.length + " válido(s) · " + dups + " possível(is) duplicado(s) · " + parsed.rejected.length + " recusado(s) · " + chosen.length + " selecionado(s) para importar";
      btn.textContent = parsed.blocked ? "Importação bloqueada: saldo não confere" : "Importar " + chosen.length + " selecionado(s)"; btn.disabled = !chosen.length || !!parsed.blocked;
    }
    rows.slice(0, MAX_ROWS).forEach(function (r) {
      var row = h("div", "gi-row"); if (!r.on) row.classList.add("off");
      var cb = h("input"); cb.type = "checkbox"; cb.checked = r.on; cb.setAttribute("aria-label", "Importar " + r.desc);
      cb.onchange = function () { r.on = cb.checked; row.classList.toggle("off", !r.on); refresh(); };
      var date = h("span", "gi-badge", fmtDate(r.date));
      var desc = h("input", "d"); desc.type = "text"; desc.value = r.desc; desc.maxLength = 120; desc.oninput = function () { r.desc = desc.value.slice(0, 120); };
      var cat = h("select", "c"); G.CATS.concat(["Entrada"]).forEach(function (c) { var o = h("option", 0, c); o.value = c; if (c === r.cat) o.selected = true; cat.appendChild(o); });
      cat.onchange = function () { r.cat = cat.value; };
      var typ = h("select", "t"); [["g", "Gasto"], ["e", "Entrada"], ["?", "Revisar"]].forEach(function (p) { var o = h("option", 0, p[1]); o.value = p[0]; if (p[0] === r.type) o.selected = true; typ.appendChild(o); });
      typ.onchange = function () { r.type = typ.value; r.review = r.type === "?"; if (r.type === "e") { r.cat = "Entrada"; cat.value = "Entrada"; } else if (r.type === "g" && r.cat === "Entrada") { r.cat = G.smartCategory(r.desc); cat.value = r.cat; } };
      var amt = h("span", "gi-amt", money(r.amount));
      r._cb = cb; r._row = row;
      row.appendChild(cb); row.appendChild(date); row.appendChild(desc); row.appendChild(cat); row.appendChild(typ); row.appendChild(amt);
      if (r.duplicate) row.appendChild(h("span", "gi-badge", "possível duplicado"));
      if (r.internal) row.appendChild(h("span", "gi-badge", "transferência interna"));
      if (r.review) row.appendChild(h("span", "gi-badge", "conferir"));
      if (r.note) row.appendChild(h("span", "gi-badge", r.note));
      list.appendChild(row);
    });
    if (rows.length > MAX_ROWS) host.appendChild(h("div", "gi-warn", "Mostrando os primeiros " + MAX_ROWS + " lançamentos; divida o extrato em períodos menores para importar o restante."));

    all.onclick = function () {
      var anyOff = rows.some(function (r) { return !r.on; });
      rows.forEach(function (r) { r.on = anyOff; if (r._cb) { r._cb.checked = anyOff; r._row.classList.toggle("off", !anyOff); } });
      refresh();
    };
    cancel.onclick = function () { host.hidden = true; current = null; msgEl().textContent = "Importação cancelada. Nada foi salvo."; };
    btn.onclick = function () { commit(rows.filter(function (r) { return r.on; }), accSel.value, parsed, fileName, rows.length); };
    var act = h("div", "gi-actions"); act.appendChild(btn); act.appendChild(all); act.appendChild(cancel); host.appendChild(act);
    refresh();
  }
  function commit(chosen, accId, parsed, fileName, total) {
    var m = msgEl();
    if (parsed.blocked) { m.textContent = "Importação bloqueada porque os saldos do extrato não conferem. Nada foi salvo."; return; }
    if (!canEdit()) { m.textContent = "Entre no seu próprio espaço para importar."; return; }
    if (!chosen.length) { m.textContent = "Nenhum lançamento selecionado."; return; }
    var bad = chosen.filter(function (r) { return r.type === "?"; });
    if (bad.length) { m.textContent = "Defina Entrada ou Gasto em " + bad.length + " lançamento(s) marcado(s) como Revisar, ou desmarque-os."; return; }
    var id = newId();
    if (!Array.isArray(S.tx)) S.tx = [];
    if (!Array.isArray(S.imports)) S.imports = [];
    chosen.forEach(function (r) {
      var t = tx(r.date, r.desc, r.internal ? "Transferência interna" : (r.type === "e" ? "Entrada" : (r.cat === "Entrada" ? "Outros" : r.cat)), accId, r.type, r.amount);
      t.internal = !!r.internal;
      t.imp = id; S.tx.push(t);
    });
    S.imports.push({ id: id, at: new Date().toISOString().slice(0, 16), file: String(fileName).slice(0, 80), bank: parsed.bank.name || "", count: chosen.length });
    S.imports = S.imports.slice(-30);
    var latest = chosen.map(function (r) { return r.date; }).sort().pop();
    sel = latest.slice(0, 7); save(); render();
    var sm = G.summarize(parsed, chosen);
    m.textContent = sm.imported + " importado(s) · " + sm.ignored + " ignorado(s) (" + sm.duplicates + " duplicado(s) e o restante desmarcados) · " + sm.rejected + " recusado(s) · " + sm.found + " encontrado(s) no arquivo. Você pode desfazer esta importação abaixo.";
    host.hidden = true; current = null; $("statementFile").value = "";
    renderHistory(); renderManage(); renderIntegrations();
  }

  // ---------- Fluxo de leitura ----------
  function onImport() {
    var file = $("statementFile").files && $("statementFile").files[0], m = msgEl();
    if (!file) { m.textContent = "Escolha um arquivo PDF, OFX, CSV ou Excel (.xlsx)."; return; }
    if (!canEdit()) { m.textContent = "Entre no seu próprio espaço para importar."; return; }
    if (/\.xls$/i.test(file.name) && !/\.xlsx$/i.test(file.name)) {
      m.textContent = "Excel antigo (.xls) não é suportado. Abra e salve como .xlsx ou exporte em CSV."; return;
    }
    if (!/\.(pdf|ofx|csv|txt|xlsx)$/i.test(file.name)) {
      m.textContent = "Formato não suportado. Use PDF, OFX, CSV ou Excel (.xlsx)."; return;
    }
    if (file.size > 20 * 1024 * 1024) { m.textContent = "Arquivo grande demais. O limite é 20 MB."; return; }
    m.textContent = "Enviando ao Finparser e conferindo as movimentações...";
    var form = new FormData();
    form.append("file", file, file.name);
    fetch("https://us-guri-statement-reader.onrender.com/v1/parse", { method: "POST", body: form })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok || !data.ok) throw new Error(data.error || data.detail || ("Falha na leitura (" + response.status + ")."));
          return data;
        });
      })
      .then(function (data) {
        var rec = data.reconciliation || {};
        var rows = (data.transactions || []).map(function (t) {
          var desc = String(t.description || "Movimentação bancária").trim();
          var kind = t.kind === "income" ? "e" : t.kind === "expense" ? "g" : "?";
          var amount = Math.round(Math.abs(Number(t.amount)) * 100) / 100;
          var internal = /cofrinho|dinheiro (?:resgatado|guardado|reservado|retirado)|aplicacao rdb|resgate rdb|transferencia interna/i.test(desc);
          return {
            date: t.date, desc: desc.slice(0, 120), amount: amount, type: kind,
            cat: kind === "e" ? "Entrada" : G.smartCategory(desc),
            internal: internal, review: kind === "?", note: kind === "?" ? "O Finparser não conseguiu definir entrada ou saída; revise." : ""
          };
        });
        var parsed = {
          bank: { name: data.bank || "Banco não identificado" },
          format: String(data.format || "arquivo").toUpperCase(),
          rows: rows, rejected: [], warnings: (data.warnings || []).map(function (w) {
            return typeof w === "string" ? w : w.message;
          }).filter(Boolean),
          stats: { found: rows.length, valid: rows.length, rejected: 0 },
          reconciliation: rec, summary: data.summary || {}
        };
        var unknown = rows.filter(function (r) { return r.type === "?"; }).length;
        if (unknown) parsed.warnings.push(unknown + " lançamento(s) ficaram sem classificação automática. Revise antes de importar.");
        if (rec.status === "mismatch") {
          parsed.blocked = true;
          parsed.warnings.unshift("IMPORTAÇÃO BLOQUEADA: os valores extraídos não fecham com os saldos do extrato. Nenhum lançamento será salvo.");
        } else if (rec.status === "verified" && Number(rec.covered) === Number(rec.total) && Number(rec.total) > 0) {
          parsed.warnings.unshift("Conferência de saldo aprovada: " + rec.covered + " de " + rec.total + " movimentações verificadas.");
        } else if (rec.status === "verified") {
          parsed.warnings.unshift("Conferência parcial: " + (rec.covered || 0) + " de " + (rec.total || rows.length) + " movimentações cobertas pelos saldos. Confira as datas e os totais.");
        } else {
          parsed.warnings.unshift("O extrato não trouxe saldos suficientes para comprovar automaticamente todas as movimentações. Confira os totais antes de salvar.");
        }
        G.markDuplicates(rows, S.tx || []);
        if (!rows.length) {
          m.textContent = "O Finparser não encontrou lançamentos para importar. " + (parsed.warnings[0] || "Tente exportar em OFX ou CSV.");
          return;
        }
        m.textContent = "Leitura concluída. Confira a prévia e a conferência de saldo abaixo.";
        showPreview(parsed, file.name);
      })
      .catch(function (e) {
        m.textContent = (e && e.message) || "Não foi possível ler esse arquivo. Tente exportar em OFX ou CSV.";
      });
  }
  // Exposição controlada para o botão de fallback da página.
  window.GuriImportRun = onImport;
  var importButton = $("importStatement");
  if (importButton) {
    importButton.type = "button";
    importButton.addEventListener("click", function (ev) {
      ev.preventDefault();
      try { onImport(); }
      catch (err) { msgEl().textContent = "Falha ao iniciar a importação: " + (err && err.message ? err.message : String(err)); }
    });
  }

  // ---------- Histórico e desfazer ----------
  function renderHistory() {
    hist.textContent = ""; hist.appendChild(h("h3", 0, "Importações anteriores"));
    var list = Array.isArray(S.imports) ? S.imports.slice().reverse() : [];
    if (!list.length) { hist.appendChild(h("div", "gi-sum", "Nenhuma importação registrada.")); return; }
    list.forEach(function (imp) {
      var row = h("div", "gi-imp"); var n = (S.tx || []).filter(function (t) { return t && t.imp === imp.id; }).length;
      row.appendChild(h("span", 0, imp.at.replace("T", " ") + " · " + (imp.bank || "banco n/i") + " · " + imp.file + " · " + n + " lançamento(s) ativo(s)"));
      var undo = h("button", 0, "Desfazer"); undo.onclick = function () {
        if (!canEdit()) { msgEl().textContent = "Entre no seu próprio espaço para desfazer."; return; }
        if (!confirm("Desfazer a importação de " + imp.file + "? " + n + " lançamento(s) serão apagados.")) return;
        S.tx = (S.tx || []).filter(function (t) { return !t || t.imp !== imp.id; });
        S.imports = S.imports.filter(function (x) { return x.id !== imp.id; });
        save(); render(); renderHistory(); renderManage(); msgEl().textContent = "Importação desfeita: " + n + " lançamento(s) removido(s).";
      };
      row.appendChild(undo); hist.appendChild(row);
    });
  }

  // ---------- Exclusão em lote ----------
  function renderManage() {
    manage.textContent = ""; manage.appendChild(h("h3", 0, "Apagar lançamentos em lote"));
    var month = (S.tx || []).filter(function (t) { return t && String(t.date).slice(0, 7) === sel; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    manage.appendChild(h("div", "gi-sum", "Mês selecionado: " + sel + " · " + month.length + " lançamento(s)"));
    var list = h("div", "gi-list"), picked = {};
    var btn = h("button", 0, "Apagar selecionados"); btn.disabled = true;
    function upd() { var n = Object.keys(picked).length; btn.disabled = !n; btn.textContent = n ? "Apagar " + n + " selecionado(s)" : "Apagar selecionados"; }
    month.forEach(function (t) {
      var row = h("label", "gi-row"); var cb = h("input"); cb.type = "checkbox";
      cb.onchange = function () { if (cb.checked) picked[t.id] = 1; else delete picked[t.id]; upd(); };
      row.appendChild(cb); row.appendChild(h("span", "gi-badge", fmtDate(t.date))); row.appendChild(h("span", "d", t.desc));
      row.appendChild(h("span", "gi-amt", (t.type === "e" ? "+" : "−") + money(t.val))); list.appendChild(row);
    });
    manage.appendChild(list);
    var all = h("button", 0, "Marcar todos do mês"); all.onclick = function () { list.querySelectorAll("input").forEach(function (c, i) { c.checked = true; picked[month[i].id] = 1; }); upd(); };
    var refresh = h("button", 0, "Atualizar lista"); refresh.onclick = renderManage;
    btn.onclick = function () {
      var ids = Object.keys(picked); if (!ids.length) return;
      if (!canEdit()) { msgEl().textContent = "Entre no seu próprio espaço para apagar."; return; }
      if (!confirm("Apagar " + ids.length + " lançamento(s)? Esta ação não pode ser desfeita (exceto via backup).")) return;
      S.tx = (S.tx || []).filter(function (t) { return !t || !picked[t.id]; });
      save(); render(); renderIntegrations(); msgEl().textContent = ids.length + " lançamento(s) apagado(s)."; renderHistory(); renderManage();
    };
    var act = h("div", "gi-actions"); act.appendChild(btn); act.appendChild(all); act.appendChild(refresh); manage.appendChild(act);
  }


  // ---------- Painel de integrações (somente status real; nada é simulado) ----------
  function renderIntegrations() {
    integ.textContent = ""; integ.appendChild(h("h3", 0, "Integrações"));
    var imps = Array.isArray(S.imports) ? S.imports : [];
    var last = imps.length ? imps[imps.length - 1].at.replace("T", " ") : "nunca";
    var total = imps.reduce(function (a, x) { return a + (Number(x.count) || 0); }, 0);
    var items = [
      ["Importação manual de extratos (PDF, OFX, CSV, XLSX)", "CONFIGURADO", "Leitura pelo Finparser no serviço · última importação: " + last + " · " + total + " lançamento(s)", "Processamento em memória; o arquivo não é salvo.", null],
      ["Open Finance (sincronização automática)", "NÃO CONFIGURADO", "Última sincronização: nunca · 0 registros · sem erros", "Exige backend e provedor; planos comerciais pagos. Veja docs/INTEGRACOES.md.", null],
      ["WhatsApp (registrar gastos por mensagem)", "NÃO CONFIGURADO", "Última sincronização: nunca · 0 registros · sem erros", "Exige API oficial da Meta, número comercial e backend para o webhook. Veja docs/INTEGRACOES.md.", null]
    ];
    items.forEach(function (it) {
      var row = h("div", "gi-imp"); var left = h("div");
      left.appendChild(h("div", 0, it[0] + " — " + it[1])); left.appendChild(h("div", "gi-sum", it[2])); left.appendChild(h("div", "gi-sum", "Custo/limite: " + it[3]));
      row.appendChild(left); integ.appendChild(row);
    });
    integ.appendChild(h("div", "gi-sum", "Status possíveis: ATIVO, DESCONECTADO, SANDBOX, SIMULADO ou NÃO CONFIGURADO. Esta tela nunca mostra uma integração como ativa sem credenciais reais."));
  }

  var details = $("statementImport");
  if (details) details.addEventListener("toggle", function () { if (details.open) { renderHistory(); renderManage(); renderIntegrations(); } });
  renderHistory(); renderManage(); renderIntegrations();
})();
