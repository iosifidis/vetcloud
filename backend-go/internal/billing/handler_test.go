package billing

import "testing"

func TestCalculateTotals(t *testing.T) {
	items := []invoiceItemInput{
		{Description: "Κλινική Εξέταση", Quantity: 1, UnitPrice: 40.00},
		{Description: "Εμβόλιο Nobivac", Quantity: 2, UnitPrice: 15.55},
	}

	subtotal, vat, total, computed := CalculateTotals(items, 24.0)

	if len(computed) != 2 {
		t.Fatalf("expected 2 computed items, got %d", len(computed))
	}
	if computed[1].LineTotal != 31.10 {
		t.Errorf("lineTotal = %.2f, want 31.10", computed[1].LineTotal)
	}
	if subtotal != 71.10 {
		t.Errorf("subtotal = %.2f, want 71.10", subtotal)
	}
	if vat != 17.06 {
		t.Errorf("vat = %.2f, want 17.06", vat)
	}
	if total != 88.16 {
		t.Errorf("total = %.2f, want 88.16", total)
	}
}

func TestValidateCreateInvoiceRequest(t *testing.T) {
	tests := []struct {
		name    string
		req     createInvoiceRequest
		wantErr bool
	}{
		{
			name:    "missing clientId",
			req:     createInvoiceRequest{Items: []invoiceItemInput{{Description: "Exam", Quantity: 1, UnitPrice: 30}}},
			wantErr: true,
		},
		{
			name:    "empty items",
			req:     createInvoiceRequest{ClientID: 1},
			wantErr: true,
		},
		{
			name:    "invalid documentType",
			req:     createInvoiceRequest{ClientID: 1, DocumentType: "OTHER", Items: []invoiceItemInput{{Description: "Exam", Quantity: 1, UnitPrice: 30}}},
			wantErr: true,
		},
		{
			name:    "negative unitPrice",
			req:     createInvoiceRequest{ClientID: 1, Items: []invoiceItemInput{{Description: "Exam", Quantity: 1, UnitPrice: -5}}},
			wantErr: true,
		},
		{
			name:    "valid default receipt",
			req:     createInvoiceRequest{ClientID: 1, Items: []invoiceItemInput{{Description: "Exam", Quantity: 1, UnitPrice: 30}}},
			wantErr: false,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			msg := validateCreateInvoiceRequest(&tc.req)
			if tc.wantErr && msg == "" {
				t.Error("expected validation error, got none")
			}
			if !tc.wantErr && msg != "" {
				t.Errorf("unexpected error: %q", msg)
			}
		})
	}
}

func TestValidatePaymentRequest(t *testing.T) {
	if msg := validatePaymentRequest(&paymentRequest{Amount: 0, Method: "POS"}); msg == "" {
		t.Error("expected error for zero amount")
	}
	if msg := validatePaymentRequest(&paymentRequest{Amount: 50, Method: "CRYPTO"}); msg == "" {
		t.Error("expected error for invalid method")
	}
	if msg := validatePaymentRequest(&paymentRequest{Amount: 50, Method: "pos"}); msg != "" {
		t.Errorf("unexpected error for valid payment: %q", msg)
	}
}
