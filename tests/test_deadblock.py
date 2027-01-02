"""Automated Playwright E2E tests for DEAD BLOCK — Pixel Zombie Survival."""

import os
import subprocess
import sys
import time
import urllib.request

import pytest
from playwright.sync_api import sync_playwright

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST_PORT = 8777
BASE_URL = f"http://127.0.0.1:{TEST_PORT}"


@pytest.fixture(scope="session")
def game_server():
    """Start local server.py on a dedicated test port for the test session."""
    proc = subprocess.Popen(
        [sys.executable, os.path.join(ROOT_DIR, "server.py"), str(TEST_PORT)],
        cwd=ROOT_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    deadline = time.time() + 10
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(BASE_URL, timeout=1) as resp:
                if resp.status == 200:
                    break
        except Exception:
            time.sleep(0.15)
    else:
        proc.terminate()
        raise RuntimeError("Local DEAD BLOCK test server did not start in time.")

    yield BASE_URL
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()


@pytest.fixture(scope="session")
def browser_instance():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        yield browser
        browser.close()


def _attach_error_collector(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
    page.on(
        "console",
        lambda msg: errors.append(f"console.error: {msg.text}")
        if msg.type == "error" and "peerjs" not in msg.text.lower()
        else None,
    )
    return errors


def test_main_menu_and_zero_errors(game_server, browser_instance):
    context = browser_instance.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()
    errors = _attach_error_collector(page)

    page.goto(game_server, wait_until="domcontentloaded")
    assert page.locator(".game-title").inner_text().strip() == "DEAD BLOCK"
    assert page.locator("#btnMenuSingle").is_visible()
    assert page.locator("#btnMenuMulti").is_visible()
    assert page.locator("#btnMenuOptions").is_visible()
    assert page.locator("#btnMenuSettings").is_visible()

    # Check Options & Settings navigation
    page.click("#btnMenuOptions")
    assert page.locator("#optionsOverlay").is_visible()
    page.click("#btnOptionsBack")
    assert page.locator("#startOverlay").is_visible()

    page.click("#btnMenuSettings")
    assert page.locator("#settingsOverlay").is_visible()
    page.click("#btnSetCrosshair")
    assert page.locator("#btnSetCrosshair").inner_text().strip() == "ZELENA"
    page.click("#btnSettingsBack")

    # Check Multiplayer Lobby opens cleanly
    page.click("#btnMenuMulti")
    assert page.locator("#multiplayerOverlay").is_visible()
    assert page.locator("#btnMpHost").is_visible()
    assert page.locator("#btnMpJoin").is_visible()
    page.click("#btnMpBack")

    assert errors == [], f"Unexpected runtime errors: {errors}"
    context.close()


def test_skin_carousel_and_single_player_hud(game_server, browser_instance):
    context = browser_instance.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()
    errors = _attach_error_collector(page)

    page.goto(game_server, wait_until="domcontentloaded")
    page.click("#btnMenuSingle")
    assert page.locator("#skinOverlay").is_visible()
    assert "1 / 10" in page.locator("#skinCarouselIndex").inner_text()

    # Cycle skins right & left
    page.click("#btnSkinNext")
    assert "2 / 10" in page.locator("#skinCarouselIndex").inner_text()
    assert page.locator("#skinCarouselName").inner_text().strip() == "SWAT"

    page.click("#btnSkinPrev")
    assert "1 / 10" in page.locator("#skinCarouselIndex").inner_text()

    # Start game
    page.click("#btnStartGame")
    assert page.locator("#hudTop").is_visible()
    assert page.locator("#hudBottom").is_visible()

    # Verify 5 pixel-icon hotbar slots exist
    assert page.locator("#weaponHotbar .hotbar-slot").count() == 5
    assert page.locator("#weaponHotbar .slot-img").count() == 5

    # Verify top-right minimap is hidden until crafted
    assert page.locator("#minimapWrap").is_hidden()

    # Verify Hunger & Thirst bars are visible
    assert page.locator("#hungerFill").is_visible()
    assert page.locator("#thirstFill").is_visible()

    assert errors == [], f"Unexpected runtime errors: {errors}"
    context.close()


def test_inventory_and_crafting_wooden_wall(game_server, browser_instance):
    context = browser_instance.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()
    errors = _attach_error_collector(page)

    page.goto(game_server, wait_until="domcontentloaded")
    page.click("#btnMenuSingle")
    page.click("#btnStartGame")

    # Open Inventory with Tab
    page.keyboard.press("Tab")
    assert page.locator("#inventoryOverlay").is_visible()
    assert page.locator("#inventoryGrid .mc-slot").count() == 24
    assert page.locator("#invPlayerCanvas").is_visible()

    # Switch to Crafting tab and craft a Wooden Wall using starter wood
    page.click("#tabCrafting")
    assert page.locator("#craftingView").is_visible()
    wall_card = page.locator(".craft-card", has_text="Drveni zid").first
    assert wall_card.is_visible()
    wall_btn = wall_card.locator(".craft-btn")
    assert wall_btn.is_enabled()
    wall_btn.click()
    assert "Drveni zid" in page.locator("#craftMsg").inner_text()

    # Close inventory with X button
    assert page.locator("#btnCloseInventory").inner_text().strip() == "✕"
    page.click("#btnCloseInventory")
    assert page.locator("#inventoryOverlay").is_hidden()

    assert errors == [], f"Unexpected runtime errors: {errors}"
    context.close()


def test_hard_mode_endless_night_and_mobile_landscape_lock(game_server, browser_instance):
    # 1. Verify HARD mode starts immediately in Night 1 (HARD) with 2-minute timer
    ctx_pc = browser_instance.new_context(viewport={"width": 1280, "height": 720})
    page = ctx_pc.new_page()
    errors = _attach_error_collector(page)

    page.goto(game_server, wait_until="domcontentloaded")
    page.click("#btnMenuSingle")
    page.click("#btnDiffHard")
    page.click("#btnStartGame")

    assert "NOĆ 1 (HARD)" in page.locator("#dayBadge").inner_text()
    assert "Sljedeća noć za:" in page.locator("#phaseSub").inner_text()
    assert errors == [], f"Unexpected runtime errors in HARD mode: {errors}"
    ctx_pc.close()

    # 2. Verify mobile portrait shows the Force Landscape rotate overlay
    ctx_port = browser_instance.new_context(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
    )
    p2 = ctx_port.new_page()
    errors2 = _attach_error_collector(p2)
    p2.goto(game_server, wait_until="domcontentloaded")
    assert p2.locator("#mobRotateOverlay").is_visible()
    assert errors2 == [], f"Unexpected runtime errors in portrait mobile: {errors2}"
    ctx_port.close()


def test_mobile_touch_controls_activate_on_touch_device(game_server, browser_instance):
    context = browser_instance.new_context(
        viewport={"width": 844, "height": 390},
        has_touch=True,
        is_mobile=True,
    )
    page = context.new_page()
    errors = _attach_error_collector(page)

    page.goto(game_server, wait_until="domcontentloaded")
    assert page.evaluate("document.body.classList.contains('is-mobile-ui')") is True

    page.click("#btnMenuSingle")
    page.click("#btnStartGame")
    page.wait_for_timeout(250)

    assert page.locator("#mobileControls").is_visible()
    assert page.locator("#mobJoyLeft").is_visible()
    assert page.locator("#mobJoyRight").is_visible()

    assert errors == [], f"Unexpected runtime errors: {errors}"
    context.close()
