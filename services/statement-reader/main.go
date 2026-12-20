package main

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	finparser "github.com/gustavoz65/finparser-lib"
)

const maxUpload = 20 << 20

type transactionDTO struct {
	Date         string  `json:"date"`
	Description  string  `json:"description"`
	Amount       string  `json:"amount"`
	Balance      *string `json:"balance,omitempty"`
	Kind         string  `json:"kind"`
	Method       string  `json:"method,omitempty"`
	Counterparty string  `json:"counterparty,omitempty"`
	ID           string  `json:"id"`
	Page         int     `json:"page,omitempty"`
	Line         int     `json:"line,omitempty"`
}

type warningDTO struct {
	Message string `json:"message"`
	Page    int    `json:"page,omitempty"`
	Line    int    `json:"line,omitempty"`
}

type mismatchDTO struct {
	Index    int    `json:"index"`
	Expected string `json:"expected"`
	Actual   string `json:"actual"`
}

type reconciliationDTO struct {
	Status   string         `json:"status"`
	Checked  int            `json:"checked"`
	Failed   int            `json:"failed"`
	Covered  int            `json:"covered"`
	Total    int            `json:"total"`
	Mismatches []mismatchDTO `json:"mismatches,omitempty"`
}

type responseDTO struct {
	OK              bool               `json:"ok"`
	Bank            string             `json:"bank,omitempty"`
	Format          string             `json:"format"`
	PeriodStart     string             `json:"period_start,omitempty"`
	PeriodEnd       string             `json:"period_end,omitempty"`
	OpeningBalance  *string            `json:"opening_balance,omitempty"`
	ClosingBalance  *string            `json:"closing_balance,omitempty"`
	Transactions    []transactionDTO   `json:"transactions"`
	Summary         map[string]string  `json:"summary"`
	Reconciliation  reconciliationDTO  `json:"reconciliation"`
	Warnings        []warningDTO       `json:"warnings,omitempty"`
}

func dateString(t time.Time) string {
	if t.IsZero() { return "" }
	return t.Format("2006-01-02")
}

func decimalString(v interface{ StringFixed(int32) string }) string {
	return v.StringFixed(2)
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func allowedOrigin(origin string) bool {
	if origin == "" { return true }
	configured := strings.TrimSpace(os.Getenv("CORS_ORIGINS"))
	if configured == "" { return true }
	for _, candidate := range strings.Split(configured, ",") {
		if strings.TrimSpace(candidate) == origin { return true }
	}
	return false
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" {
			if !allowedOrigin(origin) {
				http.Error(w, "Origem não autorizada.", http.StatusForbidden)
				return
			}
			if strings.TrimSpace(os.Getenv("CORS_ORIGINS")) == "" {
				w.Header().Set("Access-Control-Allow-Origin", "*")
			} else {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Add("Vary", "Origin")
			}
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Max-Age", "600")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func parseStatement(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]any{"ok": false, "error": "Use POST para enviar o extrato."})
		return
	}
	if !strings.HasPrefix(strings.ToLower(r.Header.Get("Content-Type")), "multipart/form-data") {
		writeJSON(w, http.StatusUnsupportedMediaType, map[string]any{"ok": false, "error": "Envie o arquivo no campo multipart 'file'."})
		return
	}

	reader, err := r.MultipartReader()
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Não consegui abrir o envio do arquivo."})
		return
	}
	var data []byte
	var filename string
	for {
		part, nextErr := reader.NextPart()
		if errors.Is(nextErr, io.EOF) { break }
		if nextErr != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Envio do arquivo incompleto."})
			return
		}
		if part.FormName() == "file" {
			filename = part.FileName()
			data, err = io.ReadAll(io.LimitReader(part, maxUpload+1))
			_ = part.Close()
			if err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Falha ao receber o arquivo."})
				return
			}
			break
		}
		_ = part.Close()
	}
	if len(data) == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Nenhum arquivo foi enviado."})
		return
	}
	if len(data) > maxUpload {
		writeJSON(w, http.StatusRequestEntityTooLarge, map[string]any{"ok": false, "error": "Arquivo acima do limite de 20 MB."})
		return
	}
	_ = filename // O formato é identificado pelo conteúdo, não pelo nome/extensão.

	st, err := finparser.ParseBytes(data,
		finparser.WithMaxBytes(maxUpload),
		finparser.WithReferenceDate(time.Now()),
	)
	if err != nil {
		status := http.StatusUnprocessableEntity
		message := "Não consegui interpretar este extrato: " + err.Error()
		if errors.Is(err, finparser.ErrTooLarge) { status = http.StatusRequestEntityTooLarge }
		if errors.Is(err, finparser.ErrNoTextLayer) {
			message = "Este PDF não tem camada de texto. Exporte o extrato em OFX ou CSV; PDFs escaneados ainda não têm OCR neste leitor."
		}
		writeJSON(w, status, map[string]any{"ok": false, "error": message})
		return
	}

	rec := st.Reconcile()
	sum := st.Summary()
	out := responseDTO{
		OK: true, Bank: st.Bank, Format: string(st.Format),
		PeriodStart: dateString(st.PeriodStart), PeriodEnd: dateString(st.PeriodEnd),
		Transactions: make([]transactionDTO, 0, len(st.Transactions)),
		Summary: map[string]string{
			"count": decimalCount(sum.Count), "income_count": decimalCount(sum.IncomeCount),
			"expense_count": decimalCount(sum.ExpenseCount), "unknown_count": decimalCount(sum.UnknownCount),
			"income": sum.Income.StringFixed(2), "expense": sum.Expense.StringFixed(2), "net": sum.Net.StringFixed(2),
		},
		Reconciliation: reconciliationDTO{
			Status: string(rec.Status), Checked: rec.Checked, Failed: rec.Failed,
			Covered: rec.Covered, Total: rec.Total,
		},
		Warnings: make([]warningDTO, 0, len(st.Warnings)),
	}
	if st.OpeningBalance != nil { v := st.OpeningBalance.StringFixed(2); out.OpeningBalance = &v }
	if st.ClosingBalance != nil { v := st.ClosingBalance.StringFixed(2); out.ClosingBalance = &v }
	for _, t := range st.Transactions {
		row := transactionDTO{
			Date: dateString(t.Date), Description: t.Description, Amount: t.Amount.StringFixed(2),
			Kind: t.Kind.String(), Method: string(t.Method), Counterparty: t.Counterparty,
			ID: t.ID, Page: t.Source.Page, Line: t.Source.Line,
		}
		if t.Balance != nil { v := t.Balance.StringFixed(2); row.Balance = &v }
		out.Transactions = append(out.Transactions, row)
	}
	for _, mismatch := range rec.Mismatches {
		out.Reconciliation.Mismatches = append(out.Reconciliation.Mismatches, mismatchDTO{
			Index: mismatch.Index, Expected: mismatch.Expected.StringFixed(2), Actual: mismatch.Actual.StringFixed(2),
		})
	}
	for _, warning := range st.Warnings {
		out.Warnings = append(out.Warnings, warningDTO{Message: warning.Message, Page: warning.Source.Page, Line: warning.Source.Line})
	}
	writeJSON(w, http.StatusOK, out)
}

func decimalCount(n int) string { return strings.TrimSpace(strings.ReplaceAll(strings.TrimSuffix(strings.TrimSuffix(time.Duration(n).String(), "ns"), "s"), "", "")) }

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "guri-finparser", "version": "2.0.0"})
	})
	mux.HandleFunc("/v1/parse", parseStatement)
	port := os.Getenv("PORT")
	if port == "" { port = "8000" }
	server := &http.Server{
		Addr: ":" + port, Handler: cors(mux),
		ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 60 * time.Second,
	}
	log.Printf("Guri Finparser API listening on :%s", port)
	log.Fatal(server.ListenAndServe())
}
