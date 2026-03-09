"""
Test the Tank Battle game:
1. Open the menu screen and screenshot
2. Press Space to start
3. Wait a few seconds for AI vs AI action
4. Screenshot the gameplay
"""
from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 850, 'height': 650})

    page.goto('http://localhost:8000/index.html')
    page.wait_for_load_state('networkidle')
    time.sleep(0.5)

    # Screenshot menu
    page.screenshot(path='/tmp/tank_menu.png')
    print('Menu screenshot saved to /tmp/tank_menu.png')

    # Start game
    page.keyboard.press('Space')
    time.sleep(3)

    # Screenshot gameplay (AI vs AI in action)
    page.screenshot(path='/tmp/tank_gameplay.png')
    print('Gameplay screenshot saved to /tmp/tank_gameplay.png')

    # Wait more to see action
    time.sleep(3)
    page.screenshot(path='/tmp/tank_gameplay2.png')
    print('Gameplay screenshot 2 saved to /tmp/tank_gameplay2.png')

    browser.close()
    print('Done!')
