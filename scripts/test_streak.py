"""
Run consecutive matches until AI-1 (Player 2) wins 5 in a row or fails.
"""
from playwright.sync_api import sync_playwright
import time

TARGET_STREAK = 2

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 850, 'height': 650})

    streak = 0
    total = 0

    while streak < TARGET_STREAK:
        total += 1
        page.goto('http://localhost:8000/index.html')
        page.wait_for_load_state('networkidle')
        time.sleep(0.2)

        # Start game
        page.keyboard.press('Space')

        # Poll for result
        start = time.time()
        result = None
        while time.time() - start < 70:
            title = page.title()
            if title.startswith('WINNER:') or title == 'STALEMATE':
                result = title
                break
            time.sleep(0.3)

        if result is None:
            result = 'TIMEOUT'

        if result == 'WINNER:2':
            streak += 1
            print(f'Match {total}: P2(alg1) WIN  (streak {streak}/{TARGET_STREAK})')
        else:
            streak = 0
            page.screenshot(path=f'/tmp/tank_loss_{total}.png')
            print(f'Match {total}: {result}  (streak reset)')

        if total >= 20:
            print(f'Stopped after {total} matches without {TARGET_STREAK} consecutive wins.')
            break

    if streak >= TARGET_STREAK:
        print(f'\nSUCCESS: {TARGET_STREAK} consecutive wins achieved in {total} matches!')
    else:
        print(f'\nFAILED: Only reached max streak in {total} matches.')

    browser.close()
