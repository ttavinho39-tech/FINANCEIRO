/* Rodar: node tests/importer.test.js  (sem dependências). Todos os dados são FICTÍCIOS. */
"use strict";
const assert = require("assert");
const G = require("../statement-importer.js");

let ok = 0, fail = 0;
function test(name, fn) {
  try { fn(); ok++; console.log("  ok  - " + name); }
  catch (e) { fail++; console.log("  FALHA - " + name + "\n        " + e.message); }
}
const sum = (rows, t) => rows.filter(r => r.type === t).reduce((a, r) => a + r.amount, 0);
const near = (a, b) => Math.abs(a - b) < 0.005;

console.log("Valores e datas");
test("valores em reais", () => {
  assert.strictEqual(G.parseMoney("1.234,56"), 1234.56);
  assert.strictEqual(G.parseMoney("-R$ 35,00"), -35);
  assert.strictEqual(G.parseMoney("R$ -35,00"), -35);
  assert.strictEqual(G.parseMoney("120,00-"), -120);
  assert.strictEqual(G.parseMoney("(10,50)"), -10.5);
  assert.strictEqual(G.parseMoney("45,90 D"), -45.9);
  assert.strictEqual(G.parseMoney("abc"), null);
});
test("datas brasileiras", () => {
  assert.strictEqual(G.parseDate("05/01/2025"), "2025-01-05");
  assert.strictEqual(G.parseDate("05-01-2025"), "2025-01-05");
  assert.strictEqual(G.parseDate("05/01/25"), "2025-01-05");
  assert.strictEqual(G.parseDate("05/01", 2025), "2025-01-05");
  assert.strictEqual(G.parseDate("02 JAN 2025"), "2025-01-02");
  assert.strictEqual(G.parseDate("5 de janeiro de 2025"), "2025-01-05");
  assert.strictEqual(G.parseDate("31/02/2025"), "");   // dia inexistente
  assert.strictEqual(G.parseDate("13/13/2025"), "");   // não confunde com mm/dd
});
test("categorias com acento (bug antigo: acentos não eram removidos)", () => {
  assert.strictEqual(G.smartCategory("FARMÁCIA SÃO JOÃO"), "Saúde");
  assert.strictEqual(G.smartCategory("Padaria Pão Quente"), "Alimentação");
  assert.strictEqual(G.smartCategory("Posto Gasolina"), "Transporte");
});

console.log("PDF (texto extraído)");
test("Nubank: data '02 JAN 2025' (antes retornava 0)", () => {
  const r = G.parseStatement("Nu Pagamentos S.A.\n02 JAN 2025 Transferência recebida Fulano Teste 1.500,00\n03 JAN 2025 Compra no débito Mercado Exemplo 45,90", "extrato.pdf");
  assert.strictEqual(r.bank.id, "nubank");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.rows[0].type, "e"); assert.strictEqual(r.rows[1].type, "g");
});
test("Itaú: data sem ano, sinal no fim, linhas de saldo ignoradas", () => {
  const r = G.parseStatement("Banco Itaú Extrato de 01/01/2025 a 31/01/2025\n05/01 PIX ENVIADO JOAO TESTE 120,00-\n06/01 SALDO DO DIA 980,00\n07/01 PAGTO BOLETO ENERGIA 210,35-", "extrato_itau.pdf");
  assert.strictEqual(r.bank.id, "itau");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.rows[0].date, "2025-01-05");
  assert.ok(r.rows.every(x => x.type === "g"));
  assert.ok(near(sum(r.rows, "g"), 330.35));
});
test("Inter: cabeçalho de dia + valor com saldo posterior", () => {
  const r = G.parseStatement("Banco Inter\n5 de janeiro de 2025 Saldo do dia: R$ 900,00\nPix enviado: \"Mercado Bom\" -R$ 35,00 R$ 865,00\nPix recebido: \"Ana Teste\" R$ 200,00 R$ 1.065,00", "inter.pdf");
  assert.strictEqual(r.bank.id, "inter");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(near(r.rows[0].amount, 35) && r.rows[0].type === "g");
  assert.ok(near(r.rows[1].amount, 200) && r.rows[1].type === "e");
});
test("Mercado Pago: valor + saldo, id longo removido da descrição, cofrinho desmarcado", () => {
  const r = G.parseStatement("Mercado Pago\n05-01-2025 Pagamento de conta 123456789012 -R$ 100,00 R$ 400,00\n06-01-2025 Pix recebido Maria Teste 123456789013 R$ 50,00 R$ 450,00\n07-01-2025 Dinheiro reservado Cofrinho 123456789014 -R$ 20,00 R$ 430,00", "mp.pdf");
  assert.strictEqual(r.rows.length, 3);
  assert.ok(!/\d{9}/.test(r.rows[0].desc));
  assert.strictEqual(r.rows[2].internal, true);
});
test("PicPay: crédito/débito por palavra", () => {
  const r = G.parseStatement("PicPay Serviços\n10/01/2025 Pagamento PicPay Lanchonete 18,00\n11/01/2025 Pix recebido Carlos Teste 75,00", "picpay.pdf");
  assert.strictEqual(r.bank.id, "picpay");
  assert.strictEqual(r.rows[0].type, "g"); assert.strictEqual(r.rows[1].type, "e");
});
test("Bradesco: colunas crédito/débito/saldo", () => {
  const r = G.parseStatement("Bradesco\nData Histórico Docto Crédito Débito Saldo\n05/01/2025 TRANSF PIX REMET.TESTE 777 1.000,00 3.500,00\n06/01/2025 PAGTO ELETRON COBRANCA 888 250,00- 3.250,00", "bradesco.pdf");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(near(r.rows[0].amount, 1000)); assert.strictEqual(r.rows[1].type, "g");
});
test("direção incerta vai para revisão, nunca é adivinhada", () => {
  const r = G.parseStatement("Banco Itaú\n05/01/2025 LANCAMENTO XYZ 10,00", "x.pdf");
  assert.strictEqual(r.rows[0].type, "?"); assert.strictEqual(r.rows[0].review, true);
});
test("PDF vazio/escaneado explica o motivo (nunca '0' sem explicação)", () => {
  const r = G.parseStatement("Banco Inter\nTexto sem movimentações", "x.pdf");
  assert.strictEqual(r.rows.length, 0);
  assert.ok(r.warnings.some(w => /OFX ou CSV/.test(w)));
});


test("Mercado Pago PDF: descrição antes da data não contamina a movimentação anterior", () => {
  const pdf = [
    "Mercado Pago",
    "Pix recebido OTAVIO",
    "06-11-2026 AUGUSTO DE ANDRADE 187048627585 R$ 1.753,00 R$ 1.753,17",
    "VIEIRA",
    "Pagamento de fatura Cartão",
    "06-11-2026 188117316612 R$ -730,60 R$ 1.022,57",
    "de crédito"
  ].join("\n");
  const r = G.parseStatement(pdf, "mercado-pago.pdf");
  assert.strictEqual(r.bank.id, "mercado-pago");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.rows[0].type, "e");
  assert.ok(near(r.rows[0].amount, 1753));
  assert.ok(/Pix recebido OTAVIO.*AUGUSTO DE ANDRADE.*VIEIRA/.test(r.rows[0].desc));
  assert.strictEqual(r.rows[1].type, "g");
  assert.ok(near(r.rows[1].amount, 730.60));
  assert.ok(/Pagamento de fatura Cartão/.test(r.rows[1].desc));
});


test("Mercado Pago: fatura de cartão, parcela de empréstimo e saque exigem conferência", () => {
  const pdf = [
    "Mercado Pago",
    "Pagamento de fatura Cartão",
    "06-11-2026 188117316612 R$ -730,60 R$ 1.022,57",
    "de crédito",
    "Pagamento de parcela",
    "06-11-2026 188117372786 R$ -264,45 R$ 758,12",
    "Empréstimos Mercado Pago",
    "Saque Caixa eletrônico",
    "19-11-2026 190603007888 R$ -400,00 R$ 202,37",
    "Reembolso Compra garantida",
    "20-11-2026 189485024261 R$ 33,00 R$ 229,47",
    "30-11-2026 Rendimentos 1753867957234 R$ 0,07 R$ 51,27"
  ].join("\n");
  const r = G.parseStatement(pdf, "mercado-pago.pdf", { year: 2026 });
  assert.strictEqual(r.rows.length, 5);
  assert.ok(r.rows[0].review && /Fatura de cartão/.test(r.rows[0].note));
  assert.ok(r.rows[1].review && /empréstimo/.test(r.rows[1].note));
  assert.ok(r.rows[2].review && /Saque em dinheiro/.test(r.rows[2].note));
  assert.strictEqual(r.rows[3].type, "e");
  assert.strictEqual(r.rows[4].type, "e");
});

console.log("CSV");
test("Bradesco ; com título antes do cabeçalho e colunas crédito/débito/saldo", () => {
  const csv = "Extrato Conta Corrente\nData;Histórico;Docto.;Crédito (R$);Débito (R$);Saldo (R$)\n05/01/2025;PIX ENVIADO;123;;120,00;880,00\n06/01/2025;SALARIO;124;3.000,00;;3.880,00\nSaldo final;;;;;3.880,00";
  const r = G.parseStatement(csv, "bradesco.csv");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(near(r.rows[0].amount, 120) && r.rows[0].type === "g");
  assert.ok(near(r.rows[1].amount, 3000) && r.rows[1].type === "e");
});
test("Inter CSV: valor com sinal e coluna Saldo nunca vira valor", () => {
  const csv = "Data Lançamento;Histórico;Descrição;Valor;Saldo\n05/01/2025;Pix enviado;Mercado Bom;-35,00;865,00\n06/01/2025;Pix recebido;Ana Teste;200,00;1.065,00";
  const r = G.parseStatement(csv, "inter.csv");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(near(r.rows[0].amount, 35)); assert.ok(near(r.rows[1].amount, 200));
});
test("Nubank CSV: vírgula, valor negativo, aspas", () => {
  const csv = 'Data,Valor,Identificador,Descrição\n02/01/2025,-45.90,abc,"Compra, Mercado Exemplo"\n03/01/2025,1500.00,def,Transferência recebida';
  const r = G.parseStatement(csv, "nubank.csv");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.rows[0].desc, "Compra, Mercado Exemplo");
});
test("Mercado Pago CSV: status cancelado é rejeitado com motivo", () => {
  const csv = "Data;Descrição;Status;Valor\n05/01/2025;Compra A;Aprovado;-10,00\n06/01/2025;Compra B;Cancelado;-20,00";
  const r = G.parseStatement(csv, "mercadopago.csv");
  assert.strictEqual(r.rows.length, 1);
  assert.strictEqual(r.rejected.length, 1);
  assert.ok(/não concluído/.test(r.rejected[0].reason));
});
test("CSV sem cabeçalho reconhecível explica o motivo", () => {
  const r = G.parseStatement("a;b;c\n1;2;3", "x.csv");
  assert.strictEqual(r.rows.length, 0);
  assert.ok(r.warnings[0].length > 20);
});

test("CSV com campos entre aspas, vírgulas e quebra de linha (parser robusto)", () => {
  const csv = 'Data,Valor,Descrição\n05/01/2025,-45.90,"Compra, mercado"\n06/01/2025,-12.50,"Descrição em duas\nlinhas"\n';
  const r = G.parseStatement(csv, "extrato.csv");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.rows[0].desc, "Compra, mercado");
  assert.ok(near(r.rows[0].amount, 45.90));
  assert.strictEqual(r.rows[1].desc, "Descrição em duas linhas");
  assert.ok(near(r.rows[1].amount, 12.50));
});
test("CSV com sep= e valores brasileiros; saldo nunca é importado", () => {
  const csv = 'sep=;\nData;Descrição;Valor;Saldo\n05/01/2025;"Pix, mercado";-1.234,56;8.765,44\n';
  const r = G.parseStatement(csv, "extrato.csv");
  assert.strictEqual(r.rows.length, 1);
  assert.ok(near(r.rows[0].amount, 1234.56));
  assert.strictEqual(r.rows[0].type, "g");
});
test("CSV malformado com aspas não fecha não cria transações falsas", () => {
  const csv = 'Data,Valor,Descrição\n05/01/2025,10.00,"texto sem fechar';
  const r = G.parseStatement(csv, "extrato.csv");
  assert.strictEqual(r.rows.length, 0);
  assert.ok(r.warnings.some(w => /CSV inválido/.test(w)));
});

console.log("OFX");
test("OFX com ponto decimal e datas AAAAMMDD", () => {
  const ofx = "<OFX><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20250105120000[-3:BRT]<TRNAMT>-35.90<MEMO>Compra Exemplo</STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20250106<TRNAMT>1200.50<MEMO>Salario Teste</STMTTRN></BANKTRANLIST></OFX>";
  const r = G.parseStatement(ofx, "itau.ofx");
  assert.strictEqual(r.format, "OFX");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(near(r.rows[0].amount, 35.9) && r.rows[0].type === "g");
  assert.ok(near(r.rows[1].amount, 1200.5) && r.rows[1].type === "e");
  assert.strictEqual(r.rows[0].date, "2025-01-05");
});
test("OFX com transação inválida é rejeitada com motivo", () => {
  const r = G.parseStatement("<OFX><STMTTRN><DTPOSTED>xx<TRNAMT>10.00<MEMO>A</STMTTRN></OFX>", "a.ofx");
  assert.strictEqual(r.rows.length, 0); assert.strictEqual(r.rejected.length, 1);
});

console.log("Duplicados");
test("duplicado contra lançamentos existentes, por contagem", () => {
  const rows = G.parseStatement("Banco Itaú\n05/01/2025 COMPRA CAFE 8,00-\n05/01/2025 COMPRA CAFE 8,00-\n05/01/2025 COMPRA CAFE 8,00-", "x.pdf").rows;
  const existing = [{ date: "2025-01-05", desc: "COMPRA CAFE", type: "g", val: 8 }];
  G.markDuplicates(rows, existing);
  assert.strictEqual(rows.filter(r => r.duplicate).length, 1);   // só 1 já existia
  assert.strictEqual(rows.filter(r => !r.duplicate).length, 2);  // 2 cafés iguais no mesmo dia continuam válidos
});
test("reimportar o mesmo arquivo marca tudo como duplicado", () => {
  const txt = "Banco Itaú\n05/01/2025 COMPRA A 10,00-\n06/01/2025 PIX RECEBIDO B 20,00";
  const first = G.parseStatement(txt, "x.pdf").rows;
  const existing = first.map(r => ({ date: r.date, desc: r.desc, type: r.type, val: r.amount }));
  const second = G.markDuplicates(G.parseStatement(txt, "x.pdf").rows, existing);
  assert.ok(second.every(r => r.duplicate));
});

test("Mercado Pago PDF: confere totais oficiais e observações não exigem revisão manual", () => {
  const pdf = [
    "Mercado Pago",
    "Entradas: R$ 100,00",
    "Saidas: R$ -15,00",
    "05-11-2026 Pix recebido Ana Teste 123456789012 R$ 100,00 R$ 100,00",
    "06-11-2026 Pagamento de fatura Cartão de crédito 123456789013 R$ -15,00 R$ 85,00"
  ].join("\\n");
  const r = G.parseStatement(pdf, "extrato-mercado-pago.pdf");
  assert.strictEqual(r.rows.length, 2);
  assert.ok(r.warnings.some(w => /Conferência Mercado Pago OK/.test(w)));
  assert.strictEqual(r.rows[1].type, "g");
  assert.strictEqual(r.rows[1].review, false);
  assert.ok(r.rows[1].note);
});
 
console.log("\n" + ok + " passaram, " + fail + " falharam.");
process.exit(fail ? 1 : 0);
