package main

import (
	"testing"
	"github.com/gustavoz65/finparser-lib"
)

func TestFinparserReadsAndReconcilesCSV(t *testing.T) {
	input := []byte("Data;Histórico;Valor;Saldo\n01/03/2026;SALDO ANTERIOR;;1.000,00\n02/03/2026;PIX RECEBIDO DE FULANO;250,00;1.250,00\n03/03/2026;COMPRA NO DEBITO;-45,90;1.204,10\n")
	st, err := finparser.ParseBytes(input)
	if err != nil { t.Fatalf("ParseBytes: %v", err) }
	if got := len(st.Transactions); got != 2 { t.Fatalf("transactions = %d, want 2", got) }
	sum := st.Summary()
	if got := sum.Income.StringFixed(2); got != "250.00" { t.Fatalf("income = %s, want 250.00", got) }
	if got := sum.Expense.StringFixed(2); got != "-45.90" { t.Fatalf("expense = %s, want -45.90", got) }
	rec := st.Reconcile()
	if rec.Status != finparser.Verified || rec.Covered != 2 {
		t.Fatalf("reconciliation = %s, covered %d/%d; want verified 2/2", rec.Status, rec.Covered, rec.Total)
	}
}
