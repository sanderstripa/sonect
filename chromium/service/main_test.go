package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestNumericVersion(t *testing.T) {
	for _, c := range []struct {
		a, b string
		want bool
	}{{"1.0.100", "1.0.94", true}, {"1.0.93", "1.0.94", false}, {"1.0.94", "1.0.94", false}, {"1.2.0", "1.10.0", false}, {"2.0.0", "1.99.99", true}} {
		if newer(c.a, c.b) != c.want {
			t.Fatal(c)
		}
	}
}
func TestDigest(t *testing.T) {
	a := asset{Size: 3, Digest: "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"}
	file := filepath.Join(t.TempDir(), "test")
	must(os.WriteFile(file, []byte("abc"), 0600))
	verify(file, a)
	for _, s := range []string{"abd", "ab", ""} {
		if s == "" {
			must(os.Remove(file))
		} else {
			must(os.WriteFile(file, []byte(s), 0600))
		}
		func() {
			defer func() {
				if recover() == nil {
					t.Fatal("accepted corrupt or missing file")
				}
			}()
			verify(file, a)
		}()
	}
}
