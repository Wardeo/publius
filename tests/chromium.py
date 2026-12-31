"""Find a Chromium that can run the fixtures. Set PUBLIUS_CHROMIUM to choose one."""
import os
from pathlib import Path


def executable(playwright):
    for candidate in (os.environ.get('PUBLIUS_CHROMIUM'), playwright.chromium.executable_path, '/usr/bin/chromium'):
        if candidate and Path(candidate).exists():
            return candidate
    raise SystemExit('No Chromium found. Run "playwright install chromium" or set PUBLIUS_CHROMIUM.')
