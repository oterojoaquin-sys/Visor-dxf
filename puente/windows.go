//go:build windows

package main

import (
	"os"
	"os/exec"
	"strings"
	"syscall"
	"time"
)

const claveRun = `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`

func ocultar(c *exec.Cmd) {
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

func abrir(u string) {
	c := exec.Command("rundll32", "url.dll,FileProtocolHandler", u)
	ocultar(c)
	_ = c.Start()
}

func arrancaSolo() bool {
	o, e := correr(5*time.Second, "reg", "query", claveRun, "/v", "PuentePC")
	x, _ := os.Executable()
	return e == nil && strings.Contains(strings.ToLower(o), strings.ToLower(x))
}

func ponerArranque(si bool) error {
	if !si {
		_, e := correr(5*time.Second, "reg", "delete", claveRun, "/v", "PuentePC", "/f")
		return e
	}
	x, e := os.Executable()
	if e != nil {
		return e
	}
	_, e = correr(5*time.Second, "reg", "add", claveRun, "/v", "PuentePC", "/t", "REG_SZ", "/d", `"`+x+`" -callado`, "/f")
	return e
}
