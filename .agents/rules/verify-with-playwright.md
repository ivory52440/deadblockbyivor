---
trigger: always_on
---

# Mandatory Playwright Verification Before Confirming a Version

Before confirming that any new version or change to **DEAD BLOCK** is complete or pushing it to GitHub:

1. Run the automated Playwright E2E test suite:
   ```powershell
   py -m pytest -v tests/test_deadblock.py
   ```
2. Verify that **all tests pass** with zero console or page errors.
3. If any test fails, fix the issue and re-run the suite until every test passes before telling the user the version is ready.
