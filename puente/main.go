// Puente PC · Herramientas de agrimensura · Otero
//
// Deja que la app del celular explore los discos de esta PC, abra planos y guarde archivos nuevos.
//   - Escucha solo dentro de la PC (127.0.0.1). Al celular llega por Tailscale: una red privada y cifrada entre
//     los equipos de la misma cuenta. No queda nada abierto a internet.
//   - Pide una clave en cada pedido.
//   - Puede copiar un archivo a otra carpeta de la PC (por ejemplo, al disco de Google Drive), siempre como archivo nuevo.
//   - No borra, no reemplaza y no ejecuta nada. No muestra carpetas del sistema ni archivos de otros tipos.
package main

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"html/template"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	version     = "1.2"
	dirApp      = "127.0.0.1:8765" // lo que publica Tailscale
	dirPanel    = "127.0.0.1:8766" // panel: solo desde esta PC, no se publica
	maxSubida   = 64 << 20
	maxListados = 5000
)

type config struct {
	Clave string `json:"clave"`
}

var (
	cfg      config
	cfgRuta  string
	raices   []string // solo para pruebas fuera de Windows
	fallos   = map[string]int{}
	fallosT  time.Time
	fallosMu sync.Mutex
	usoMu    sync.Mutex
	ultimo   time.Time
)

// tipos de archivo que se pueden ver y abrir, y los que se pueden guardar
var leibles = conj(".dxf .dwg .zip .jpg .jpeg .png .webp .jgw .pgw .wld .tfw .csv .txt .pdf .croquis .kml .prj .obs .rnx .nav .las .laz .tif .tiff .gif .bmp .heic .mp4 .mov .doc .docx .xls .xlsx .ppt .pptx .odt .ods .rtf .rar .7z .kmz .shp .shx .dbf .cpg .bin .mrk .nmea .p4d .ctb .rw5 .dat .json .gpkg")
var guardables = conj(".dxf .png .croquis .csv .kml .txt .pdf")

// carpetas que nunca se muestran
var vedadas = conj("windows|program files|program files (x86)|programdata|appdata|recovery|perflogs|msocache|config.msi|system volume information|node_modules", "|")

func conj(s string, sep ...string) map[string]bool {
	c := " "
	if len(sep) > 0 {
		c = sep[0]
	}
	m := map[string]bool{}
	for _, x := range strings.Split(s, c) {
		m[x] = true
	}
	return m
}

func nuevaClave() string {
	const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789" // sin las que se confunden
	b := make([]byte, 12)
	r := make([]byte, 1)
	for i := 0; i < len(b); {
		if _, e := rand.Read(r); e != nil {
			panic(e)
		}
		if int(r[0]) < 256-256%len(letras) {
			b[i] = letras[int(r[0])%len(letras)]
			i++
		}
	}
	return string(b[:4]) + "-" + string(b[4:8]) + "-" + string(b[8:])
}

func cargar() error {
	d, e := os.UserConfigDir()
	if e != nil {
		return e
	}
	d = filepath.Join(d, "HerramientasAgrimensura")
	if e = os.MkdirAll(d, 0o700); e != nil {
		return e
	}
	cfgRuta = filepath.Join(d, "puente.json")
	if b, e := os.ReadFile(cfgRuta); e == nil {
		_ = json.Unmarshal(b, &cfg)
	}
	if len(cfg.Clave) < 12 {
		cfg.Clave = nuevaClave()
		return guardarCfg()
	}
	return nil
}

func guardarCfg() error {
	b, _ := json.Marshal(cfg)
	return os.WriteFile(cfgRuta, b, 0o600)
}

/* ---------- rutas ---------- */

var errVedada = errors.New("esa carpeta no se puede ver")

func discos() []string {
	if runtime.GOOS != "windows" {
		return raices
	}
	var r []string
	for c := 'C'; c <= 'Z'; c++ {
		p := string(c) + `:\`
		if _, e := os.Stat(p); e == nil {
			r = append(r, p)
		}
	}
	return r
}

func partePermitida(n string) bool {
	l := strings.ToLower(strings.TrimRight(n, ". ")) // Windows ignora puntos y espacios al final
	return l != "" && !vedadas[l] && !strings.HasPrefix(l, "$") && !strings.HasPrefix(l, ".") && !strings.ContainsAny(l, `:~`)
}

// limpia la ruta y comprueba que esté en un disco de la PC y no pase por carpetas vedadas
func validar(p string) (string, error) {
	if p == "" || strings.ContainsRune(p, 0) || strings.HasPrefix(p, `\\`) || strings.HasPrefix(p, "//") {
		return "", errVedada
	}
	p = filepath.Clean(p)
	if !filepath.IsAbs(p) {
		return "", errVedada
	}
	for _, d := range discos() {
		rel, e := filepath.Rel(d, p)
		if e != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
			continue
		}
		if rel == "." {
			return p, nil
		}
		for _, x := range strings.Split(rel, string(filepath.Separator)) {
			if !partePermitida(x) {
				return "", errVedada
			}
		}
		return p, nil
	}
	return "", errVedada
}

// igual que validar, pero además sigue los accesos directos del sistema de archivos: el destino real también tiene que estar permitido
func validarReal(p string) (string, error) {
	p, e := validar(p)
	if e != nil {
		return "", e
	}
	r, e := filepath.EvalSymlinks(p)
	if e != nil {
		if os.IsNotExist(e) {
			return "", e
		}
		return p, nil // algunos discos virtuales (Google Drive) no lo permiten; la ruta escrita ya está validada
	}
	if _, e = validar(r); e != nil {
		return "", e
	}
	return p, nil
}

/* ---------- pedidos de la app ---------- */

func responder(w http.ResponseWriter, cod int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(cod)
	_ = json.NewEncoder(w).Encode(v)
}

func falla(w http.ResponseWriter, cod int, m string) {
	responder(w, cod, map[string]string{"error": m})
}

func conClave(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		fallosMu.Lock()
		if time.Since(fallosT) > time.Minute {
			fallos, fallosT = map[string]int{}, time.Now()
		}
		muchos := fallos["x"] >= 20
		fallosMu.Unlock()
		if muchos {
			falla(w, 429, "demasiados intentos: esperá un minuto")
			return
		}
		k := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		if subtle.ConstantTimeCompare([]byte(k), []byte(cfg.Clave)) != 1 {
			fallosMu.Lock()
			fallos["x"]++
			fallosMu.Unlock()
			falla(w, 401, "clave incorrecta")
			return
		}
		usoMu.Lock()
		ultimo = time.Now()
		usoMu.Unlock()
		h(w, r)
	}
}

func estado(w http.ResponseWriter, r *http.Request) {
	n, _ := os.Hostname()
	responder(w, 200, map[string]any{"nombre": n, "version": version, "discos": discos()})
}

type archivo struct {
	N string `json:"n"`
	T int64  `json:"t"`
	M int64  `json:"m"`
}

func listar(w http.ResponseWriter, r *http.Request) {
	p, e := validarReal(r.URL.Query().Get("ruta"))
	if e != nil {
		falla(w, 404, "no se encuentra esa carpeta")
		return
	}
	l, e := os.ReadDir(p)
	if e != nil {
		falla(w, 404, "no se puede abrir esa carpeta")
		return
	}
	cs, as := []string{}, []archivo{}
	for _, x := range l {
		if !partePermitida(x.Name()) || len(cs)+len(as) >= maxListados {
			continue
		}
		dir := x.IsDir()
		if !dir && x.Type()&(os.ModeSymlink|os.ModeIrregular) != 0 { // uniones de Windows y carpetas de discos virtuales
			i, e := os.Stat(filepath.Join(p, x.Name()))
			dir = e == nil && i.IsDir()
		}
		if dir {
			cs = append(cs, x.Name())
		} else if leibles[strings.ToLower(filepath.Ext(x.Name()))] {
			if i, e := x.Info(); e == nil {
				as = append(as, archivo{x.Name(), i.Size(), i.ModTime().UnixMilli()})
			}
		}
	}
	sort.Slice(cs, func(i, j int) bool { return strings.ToLower(cs[i]) < strings.ToLower(cs[j]) })
	sort.Slice(as, func(i, j int) bool { return as[i].M > as[j].M })
	responder(w, 200, map[string]any{"ruta": p, "carpetas": cs, "archivos": as})
}

func archivoH(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query().Get("ruta")
	ext := strings.ToLower(filepath.Ext(q))
	switch r.Method {
	case http.MethodGet:
		p, e := validarReal(q)
		if e != nil || !leibles[ext] {
			falla(w, 404, "no se puede abrir ese archivo")
			return
		}
		f, e := os.Open(p)
		if e != nil {
			falla(w, 404, "no se puede abrir ese archivo")
			return
		}
		defer f.Close()
		i, e := f.Stat()
		if e != nil || !i.Mode().IsRegular() {
			falla(w, 404, "no se puede abrir ese archivo")
			return
		}
		w.Header().Set("Content-Type", "application/octet-stream")
		http.ServeContent(w, r, "", i.ModTime(), f)
	case http.MethodPut:
		p, e := validar(q)
		if e != nil || !guardables[ext] || strings.ContainsAny(filepath.Base(p), `<>:"|?*`) {
			falla(w, 400, "no se puede guardar ahí")
			return
		}
		if _, e = validarReal(filepath.Dir(p)); e != nil {
			falla(w, 404, "no existe esa carpeta")
			return
		}
		f, e := os.OpenFile(p, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644) // nunca reemplaza
		if os.IsExist(e) {
			falla(w, 409, "ya hay un archivo con ese nombre")
			return
		}
		if e != nil {
			falla(w, 500, "no se pudo guardar")
			return
		}
		_, e = io.Copy(f, http.MaxBytesReader(w, r.Body, maxSubida))
		if c := f.Close(); e == nil {
			e = c
		}
		if e != nil {
			_ = os.Remove(p) // solo el archivo incompleto que se acaba de crear
			falla(w, 500, "se cortó el envío")
			return
		}
		responder(w, 200, map[string]string{"ruta": p})
	default:
		falla(w, 405, "no permitido")
	}
}

/* ---------- copiar dentro de la PC ---------- */

// una copia por vez; el celular pregunta cómo va, y sigue aunque se corte la conexión
type copia struct {
	N     string `json:"n"`
	Hecho int64  `json:"hecho"`
	Total int64  `json:"total"`
	Fin   bool   `json:"fin"`
	Error string `json:"error"`
}

var (
	copiaMu sync.Mutex
	copiaA  = copia{Fin: true}
)

type cuenta struct{}

func (cuenta) Write(b []byte) (int, error) {
	copiaMu.Lock()
	copiaA.Hecho += int64(len(b))
	copiaMu.Unlock()
	return len(b), nil
}

func copiar(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		copiaMu.Lock()
		c := copiaA
		copiaMu.Unlock()
		// el motivo va en "motivo": "error" es para los pedidos que fallan
		responder(w, 200, map[string]any{"n": c.N, "hecho": c.Hecho, "total": c.Total, "fin": c.Fin, "motivo": c.Error})
		return
	}
	if r.Method != http.MethodPut {
		falla(w, 405, "no permitido")
		return
	}
	de, e := validarReal(r.URL.Query().Get("de"))
	if e != nil || !leibles[strings.ToLower(filepath.Ext(de))] {
		falla(w, 404, "no se puede abrir ese archivo")
		return
	}
	dir, e := validarReal(r.URL.Query().Get("a"))
	if e != nil {
		falla(w, 404, "no existe esa carpeta")
		return
	}
	if i, e := os.Stat(dir); e != nil || !i.IsDir() {
		falla(w, 404, "no existe esa carpeta")
		return
	}
	f, e := os.Open(de)
	if e != nil {
		falla(w, 404, "no se puede abrir ese archivo")
		return
	}
	i, e := f.Stat()
	if e != nil || !i.Mode().IsRegular() {
		f.Close()
		falla(w, 404, "no se puede abrir ese archivo")
		return
	}
	copiaMu.Lock()
	if !copiaA.Fin {
		copiaMu.Unlock()
		f.Close()
		falla(w, 423, "ya hay una copia en curso")
		return
	}
	a := filepath.Join(dir, filepath.Base(de))
	g, e := os.OpenFile(a, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644) // nunca reemplaza
	if e != nil {
		copiaMu.Unlock()
		f.Close()
		if os.IsExist(e) {
			falla(w, 409, "ya hay un archivo con ese nombre")
		} else {
			falla(w, 500, "no se pudo guardar en esa carpeta")
		}
		return
	}
	copiaA = copia{N: filepath.Base(de), Total: i.Size()}
	copiaMu.Unlock()
	go func() {
		defer f.Close()
		n, e := io.Copy(io.MultiWriter(g, cuenta{}), f)
		if c := g.Close(); e == nil {
			e = c
		}
		if e == nil && n != i.Size() {
			e = io.ErrUnexpectedEOF
		}
		if e != nil {
			_ = os.Remove(a) // solo la copia incompleta que se acaba de crear
		}
		copiaMu.Lock()
		copiaA.Fin = true
		if e != nil {
			copiaA.Error = "se cortó la copia: puede faltar espacio"
		}
		copiaMu.Unlock()
	}()
	responder(w, 202, map[string]string{"ruta": a})
}

func rutasApp() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/estado", conClave(estado))
	m.HandleFunc("/lista", conClave(listar))
	m.HandleFunc("/archivo", conClave(archivoH))
	m.HandleFunc("/copiar", conClave(copiar))
	return m
}

/* ---------- Tailscale ---------- */

func tailscale() string {
	if p, e := exec.LookPath("tailscale"); e == nil {
		return p
	}
	p := filepath.Join(os.Getenv("ProgramFiles"), "Tailscale", "tailscale.exe")
	if _, e := os.Stat(p); e == nil {
		return p
	}
	return ""
}

func correr(t time.Duration, prog string, a ...string) (string, error) {
	c := exec.Command(prog, a...)
	ocultar(c)
	var b strings.Builder
	c.Stdout, c.Stderr = &b, &b
	if e := c.Start(); e != nil {
		return "", e
	}
	fin := make(chan error, 1)
	go func() { fin <- c.Wait() }()
	select {
	case e := <-fin:
		return b.String(), e
	case <-time.After(t):
		_ = c.Process.Kill()
		<-fin
		return b.String(), errors.New("tardó demasiado")
	}
}

type red struct {
	Instalado, Conectado, Publicado bool
	Direccion, Aviso, Enlace        string
}

func verRed() red {
	var r red
	t := tailscale()
	if t == "" {
		return r
	}
	r.Instalado = true
	o, e := correr(8*time.Second, t, "status", "--json")
	var s struct {
		BackendState string
		Self         struct{ DNSName string }
	}
	if i := strings.Index(o, "{"); i >= 0 {
		_ = json.Unmarshal([]byte(o[i:]), &s)
	}
	if e != nil && s.BackendState == "" {
		return r
	}
	r.Conectado = s.BackendState == "Running"
	r.Direccion = strings.TrimSuffix(s.Self.DNSName, ".")
	if o, e = correr(8*time.Second, t, "serve", "status"); e == nil {
		r.Publicado = strings.Contains(o, "127.0.0.1:8765") || strings.Contains(o, "localhost:8765")
	}
	return r
}

func publicar() (string, string) {
	t := tailscale()
	if t == "" {
		return "Falta instalar Tailscale.", ""
	}
	o, e := correr(15*time.Second, t, "serve", "--bg", "8765")
	if e == nil {
		return "", ""
	}
	for _, x := range strings.Fields(o) { // la primera vez pide habilitarlo en la cuenta
		if strings.HasPrefix(x, "https://login.tailscale.com/") {
			return "Falta habilitarlo en tu cuenta de Tailscale. Abrí el enlace, aceptá y tocá Vincular de nuevo.", x
		}
	}
	return "Tailscale respondió: " + strings.TrimSpace(o), ""
}

/* ---------- panel en la PC ---------- */

var panelT = template.Must(template.New("p").Parse(`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Puente PC · Otero</title><meta name="viewport" content="width=device-width">
<style>body{margin:0;background:#000;color:#e9fffc;font:17px/1.55 system-ui,Segoe UI,sans-serif}main{max-width:640px;margin:0 auto;padding:36px 20px}h1{font-size:30px;margin:0}h1+p{color:#7fb9b6;margin:2px 0 26px}section{border:1.5px solid #0b4a4c;border-radius:12px;padding:16px 18px;margin:14px 0;background:#041012}h2{font-size:17px;margin:0 0 6px}.ok{color:#19e6d6}.mal{color:#ff7a59}code{display:block;font:700 22px/1.4 ui-monospace,Consolas,monospace;color:#19e6d6;overflow-wrap:anywhere;user-select:all}button{font:700 16px system-ui,Segoe UI;background:#19e6d6;color:#00211f;border:0;border-radius:9px;padding:12px 18px;cursor:pointer;margin:6px 8px 0 0}button.s{background:#0f1c1e;color:#19e6d6;border:1.5px solid #0b4a4c}a{color:#19e6d6}p{margin:6px 0}</style>
<main><h1>Puente PC</h1><p>Herramientas de agrimensura · Otero</p>
{{if .Aviso}}<section><p class="mal">{{.Aviso}}</p>{{if .Enlace}}<p><a href="{{.Enlace}}" target="_blank" rel="noreferrer">Abrir el enlace de Tailscale</a></p>{{end}}</section>{{end}}
<section><h2>1. Red privada</h2>
{{if not .Red.Instalado}}<p class="mal">Falta Tailscale en esta PC.</p><p><a href="https://tailscale.com/download/windows" target="_blank" rel="noreferrer">Descargarlo</a>, instalarlo y entrar con tu cuenta. En el celular, la misma app con la misma cuenta. Después actualizá esta página.</p>
{{else if not .Red.Conectado}}<p class="mal">Tailscale está instalado, pero sin conexión. Abrilo y entrá con tu cuenta.</p>
{{else if not .Red.Publicado}}<p>Tailscale está conectado. Falta vincular el puente.</p><form method="post" action="/vincular"><input type="hidden" name="s" value="{{.Sello}}"><button>Vincular</button></form>
{{else}}<p class="ok">Vinculado.</p>{{end}}</section>
<section><h2>2. Datos para la app del celular</h2><p>Dirección</p><code>{{if .Red.Direccion}}{{.Red.Direccion}}{{else}}—{{end}}</code><p>Clave</p><code>{{.Clave}}</code>
<form method="post" action="/clave"><input type="hidden" name="s" value="{{.Sello}}"><button class="s">Cambiar la clave</button></form></section>
<section><h2>3. Arrancar con Windows</h2><p>{{if .Arranque}}<span class="ok">Activado:</span> el puente queda listo cada vez que prendés la PC e iniciás sesión.{{else}}Para que el celular la encuentre siempre que esté prendida.{{end}}</p>
<form method="post" action="/arranque"><input type="hidden" name="s" value="{{.Sello}}"><button class="{{if .Arranque}}s{{end}}">{{if .Arranque}}Desactivar{{else}}Activar{{end}}</button></form></section>
<section><h2>Qué puede hacer el celular</h2><p>Ver carpetas, abrir planos, fotos y datos, y guardar archivos nuevos. No puede borrar, reemplazar ni ejecutar nada, ni ver las carpetas del sistema.</p><p>{{.Uso}}</p>
<form method="post" action="/salir"><input type="hidden" name="s" value="{{.Sello}}"><button class="s">Cerrar el puente</button></form></section></main></html>`))

var sello = nuevaClave()

func rutasPanel() http.Handler {
	aviso, enlace := "", ""
	var mu sync.Mutex
	m := http.NewServeMux()
	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		mu.Lock()
		a, l := aviso, enlace
		aviso, enlace = "", ""
		mu.Unlock()
		usoMu.Lock()
		u := "Todavía no se conectó ningún celular."
		if !ultimo.IsZero() {
			u = "Última conexión del celular: " + ultimo.Format("02/01 15:04")
		}
		usoMu.Unlock()
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Cache-Control", "no-store")
		_ = panelT.Execute(w, map[string]any{"Red": verRed(), "Clave": cfg.Clave, "Arranque": arrancaSolo(), "Aviso": a, "Enlace": l, "Uso": u, "Sello": sello})
	})
	post := func(f func()) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			if r.Method != http.MethodPost || subtle.ConstantTimeCompare([]byte(r.FormValue("s")), []byte(sello)) != 1 {
				http.Error(w, "no permitido", 403)
				return
			}
			f()
			http.Redirect(w, r, "/", http.StatusSeeOther)
		}
	}
	decir := func(a, l string) { mu.Lock(); aviso, enlace = a, l; mu.Unlock() }
	m.HandleFunc("/vincular", post(func() { decir(publicar()) }))
	m.HandleFunc("/clave", post(func() {
		cfg.Clave = nuevaClave()
		_ = guardarCfg()
		decir("Clave cambiada: cargá la nueva en el celular.", "")
	}))
	m.HandleFunc("/arranque", post(func() {
		if e := ponerArranque(!arrancaSolo()); e != nil {
			decir("No se pudo cambiar el arranque: "+e.Error(), "")
		}
	}))
	m.HandleFunc("/salir", post(func() { go func() { time.Sleep(400 * time.Millisecond); os.Exit(0) }() }))
	// solo se atiende si la dirección pedida es la local: evita que otra página web lo use
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != dirPanel {
			http.Error(w, "no permitido", 403)
			return
		}
		m.ServeHTTP(w, r)
	})
}

func main() {
	callado := false
	for _, a := range os.Args[1:] {
		if a == "-callado" { // arranque con Windows: sin abrir el panel
			callado = true
		} else if runtime.GOOS != "windows" {
			raices = append(raices, a)
		}
	}
	la, e := net.Listen("tcp", dirApp)
	if e != nil { // ya está abierto: solo muestra el panel
		if !callado {
			abrir("http://" + dirPanel + "/")
		}
		return
	}
	if e = cargar(); e != nil {
		return
	}
	lp, e := net.Listen("tcp", dirPanel)
	if e != nil {
		return
	}
	go func() {
		s := &http.Server{Handler: rutasPanel(), ReadHeaderTimeout: 10 * time.Second}
		_ = s.Serve(lp)
	}()
	if !callado {
		abrir("http://" + dirPanel + "/")
	}
	s := &http.Server{Handler: rutasApp(), ReadHeaderTimeout: 10 * time.Second}
	_ = s.Serve(la)
}
