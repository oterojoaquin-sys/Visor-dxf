//go:build !windows

package main

import "os/exec"

func ocultar(*exec.Cmd)        {}
func abrir(string)             {}
func arrancaSolo() bool        { return false }
func ponerArranque(bool) error { return nil }
