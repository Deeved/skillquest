// Pacote httpapi reúne as rotas HTTP da API: a página de exemplo e a rota de saúde.
package httpapi

import (
	"io"
	"net/http"
)

// Message é o texto devolvido pela rota de exemplo.
const Message = "API do SkillQuest (esqueleto de exemplo)\n"

// HealthBody é o corpo fixo da rota de saúde. Não traz versão nem dados internos.
const HealthBody = `{"status":"ok"}`

// NewHandler devolve o roteador da API.
func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", root)
	// Sem método no padrão: o próprio handler confere o método, para que HEAD também receba 405.
	mux.HandleFunc("/api/health", health)
	return mux
}

func root(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_, _ = io.WriteString(w, Message)
}

// health responde 200 só a GET, sem exigir sessão. Outros métodos recebem 405 com Allow: GET.
func health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_, _ = io.WriteString(w, HealthBody)
}
