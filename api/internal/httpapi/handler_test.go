package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func serve(method, path string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	NewHandler().ServeHTTP(rec, httptest.NewRequest(method, path, nil))
	return rec
}

func TestRootReturnsOK(t *testing.T) {
	rec := serve(http.MethodGet, "/")
	want := http.StatusOK
	if rec.Code != want {
		t.Fatalf("status = %d, esperado %d", rec.Code, want)
	}
	if got := rec.Body.String(); got != Message {
		t.Fatalf("corpo = %q, esperado %q", got, Message)
	}
}

func TestUnknownPathReturnsNotFound(t *testing.T) {
	if rec := serve(http.MethodGet, "/nao-existe"); rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusNotFound)
	}
}

func TestHealthReturnsOK(t *testing.T) {
	rec := serve(http.MethodGet, "/api/health")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusOK)
	}
	if got := rec.Header().Get("Content-Type"); got != "application/json" {
		t.Fatalf("Content-Type = %q, esperado %q", got, "application/json")
	}
	if got := rec.Body.String(); got != `{"status":"ok"}` {
		t.Fatalf("corpo = %q, esperado %q", got, `{"status":"ok"}`)
	}
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("corpo não é JSON: %v", err)
	}
	if len(body) != 1 || body["status"] != "ok" {
		t.Fatalf("corpo = %v, esperado só status = ok", body)
	}
}

func TestHealthDoesNotRequireSession(t *testing.T) {
	cases := map[string]string{
		"sem cookie":                   "",
		"com cookie fictício inválido": "session=ficticio-invalido",
	}
	for name, cookie := range cases {
		t.Run(name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
			if cookie != "" {
				req.Header.Set("Cookie", cookie)
			}
			rec := httptest.NewRecorder()
			NewHandler().ServeHTTP(rec, req)
			if rec.Code != http.StatusOK {
				t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusOK)
			}
		})
	}
}

func TestHealthRejectsOtherMethods(t *testing.T) {
	methods := []string{
		http.MethodHead,
		http.MethodPost,
		http.MethodPut,
		http.MethodPatch,
		http.MethodDelete,
		http.MethodOptions,
		http.MethodTrace,
		http.MethodConnect,
	}
	for _, method := range methods {
		t.Run(method, func(t *testing.T) {
			rec := serve(method, "/api/health")
			if rec.Code != http.StatusMethodNotAllowed {
				t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusMethodNotAllowed)
			}
			if got := rec.Header().Values("Allow"); len(got) != 1 || got[0] != "GET" {
				t.Fatalf("Allow = %q, esperado exatamente %q", got, "GET")
			}
		})
	}
}

func TestHealthOtherPathsReturnNotFound(t *testing.T) {
	for _, path := range []string{"/api/health/", "/api/healthz", "/api/health/extra"} {
		t.Run(path, func(t *testing.T) {
			if rec := serve(http.MethodGet, path); rec.Code != http.StatusNotFound {
				t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusNotFound)
			}
		})
	}
}

func TestRootRejectsPost(t *testing.T) {
	rec := serve(http.MethodPost, "/")
	if rec.Code != http.StatusMethodNotAllowed {
		t.Fatalf("status = %d, esperado %d", rec.Code, http.StatusMethodNotAllowed)
	}
}
