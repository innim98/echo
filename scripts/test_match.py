"""
Run a single AI vs AI match and report the result.
Polls document.title for WINNER:1, WINNER:2, or STALEMATE.
"""
from playwright.sync_api import sync_playwright
import time
import sys

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 850, 'height': 650})

    page.goto('http://localhost:8000/index.html')
    page.wait_for_load_state('networkidle')
    time.sleep(0.3)

    # Start game
    page.keyboard.press('Space')

    # Poll for result (max 60s)
    start = time.time()
    result = None
    while time.time() - start < 65:
        title = page.title()
        if title.startswith('WINNER:') or title == 'STALEMATE':
            result = title
            break
        time.sleep(0.5)

    if result is None:
        result = 'TIMEOUT'

    # Take screenshot
    page.screenshot(path='/tmp/tank_result.png')
    browser.close()

    print(result)
    sys.exit(0)
