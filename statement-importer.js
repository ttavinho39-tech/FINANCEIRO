/* Adaptador de interface: a leitura dos arquivos é feita pelo Finparser no backend. */
(function (root) {
  "use strict";
  var CATS = ["Alimentação", "Transporte", "Moradia", "Saúde", "Lazer", "Educação", "Outros"];
  function normalize(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim().toUpperCase();
  }
  function smartCategory(description) {
    var d = normalize(description).toLowerCase();
    if (/mercado|supermerc|padaria|restaurante|lanch|ifood|comida|acougue|hortifruti|pizz|burger|cafe|sorvet|acai/.test(d)) return "Alimentação";
    if (/\buber\b|\b99\b|combust|gasolina|etanol|posto|onibus|transporte|estacion|pedagio|sem parar|moto\b|carro|bilhete unico/.test(d)) return "Transporte";
    if (/aluguel|condominio|\bagua\b|energia|\bluz\b|internet|telefone|\bgas\b|enel|sabesp|claro|vivo|tim\b|oi\b/.test(d)) return "Moradia";
    if (/farmacia|drogaria|medic|hospital|consulta|dent|saude|exame|plano de saude/.test(d)) return "Saúde";
    if (/cinema|netflix|spotify|jogo|steam|playstation|\bps5\b|lazer|\bbar\b|show|ingresso|disney|prime video|youtube/.test(d)) return "Lazer";
    if (/curso|escola|faculdade|livro|senai|educacao|mensalidade esc/.test(d)) return "Educação";
    return "Outros";
  }
  function keyOf(date, desc, type, amount) {
    return [date, normalize(desc), type, Number(amount).toFixed(2)].join("|");
  }
  function markDuplicates(rows, existingTx) {
    var count = {};
    (existingTx || []).forEach(function (t) {
      if (!t) return;
      var k = keyOf(t.date, t.desc, t.type, t.val);
      count[k] = (count[k] || 0) + 1;
    });
    rows.forEach(function (r) {
      var k = keyOf(r.date, r.desc, r.type, r.amount);
      if (count[k] > 0) { r.duplicate = true; count[k]--; }
      else r.duplicate = false;
    });
    return rows;
  }
  function summarize(parsed, chosen) {
    var imported = chosen.length;
    var duplicates = parsed.rows.filter(function (r) { return r.duplicate; }).length;
    return {
      found: parsed.stats.found, imported: imported,
      ignored: parsed.rows.length - imported, duplicates: duplicates,
      rejected: parsed.rejected.length
    };
  }
  root.GuriImporter = {
    CATS: CATS, normalize: normalize, smartCategory: smartCategory,
    markDuplicates: markDuplicates, summarize: summarize
  };
})(typeof window !== "undefined" ? window : this);
