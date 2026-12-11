//go:build windows

package soulu

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"connect-installer.local/core/core"
)

// RunUpdate handles the two private updater modes before the setup UI starts.
func (a *Adapter) RunUpdate(args []string) (bool, error) {
	if len(args) == 0 {
		return false, nil
	}
	prepare := args[0] == "--sonect-prepare-update"
	apply := args[0] == "--sonect-apply-update"
	if !prepare && !apply {
		return false, nil
	}
	if (prepare && len(args) != 2) || (apply && len(args) != 3) {
		return true, fmt.Errorf("invalid update arguments")
	}
	dir, err := core.ValidateDir(a.dir)
	if err != nil {
		return true, err
	}
	browser := filepath.Join(dir, "Sonect.exe")
	if !strings.EqualFold(browser, filepath.Clean(args[1])) {
		return true, fmt.Errorf("update target is not the registered Sonect installation")
	}
	if info, err := os.Stat(browser); err != nil || !info.Mode().IsRegular() {
		return true, fmt.Errorf("installed Sonect executable is unavailable")
	}
	self, err := os.Executable()
	if err != nil {
		return true, err
	}
	stage := self + ".prepared"
	if prepare {
		raw, err := assets.ReadFile("payload.zip")
		if err != nil {
			return true, err
		}
		if verifyRuntime(raw, stage) == nil {
			return true, nil
		}
		temp, err := os.MkdirTemp(filepath.Dir(self), "sonect-prepare-")
		if err != nil {
			return true, err
		}
		defer os.RemoveAll(temp)
		if err := core.UnpackPrepared(raw, temp, "sonect-native", "Sonect.exe"); err != nil {
			return true, err
		}
		if err := verifyRuntime(raw, temp); err != nil {
			return true, err
		}
		if err := os.RemoveAll(stage); err != nil {
			return true, err
		}
		return true, os.Rename(temp, stage)
	}
	if !filepath.IsAbs(args[2]) {
		return true, fmt.Errorf("invalid Sonect profile path")
	}
	a.updateStage = stage
	if err := a.Install(core.Options{Path: dir}); err != nil {
		return true, err
	}
	_ = os.RemoveAll(stage)
	command := exec.Command(browser, "--user-data-dir="+args[2])
	command.Dir = dir
	return true, command.Start()
}
