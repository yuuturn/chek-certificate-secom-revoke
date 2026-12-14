# Test certificate fixtures

These files are generated only for the test suite. The private keys are not
used by the application and must never be used for a real site.

- `test-root.pem` / `test-root.key`: local root CA (`Test Root CA`)
- `test-intermediate.pem` / `test-intermediate.key`: local intermediate CA with
  CN `SECOM Passport for Web OV RSA CA 2024` (the name is used to exercise the
  affected-CA rule)
- `leaf-before-cutoff.pem`: leaf with notBefore `2026-11-05T10:56:59Z`
- `leaf-at-cutoff.pem`: leaf with notBefore `2026-11-05T10:57:00Z`
- `leaf-after-cutoff.pem`: leaf with notBefore `2026-11-06T00:00:00Z`
- `test-leaf.key`: shared key for the test leaves
- `test-chain.pem`: the before-cutoff leaf followed by the test intermediate

The test root is not trusted by any system and is unrelated to SECOM Trust
Systems.
