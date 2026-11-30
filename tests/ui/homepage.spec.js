import { test, expect } from '@playwright/test';

test.describe('Homepage UI and Responsive Navigation Menu', () => {
  // Test desktop layout
  test('Desktop layout displays navbar horizontally with hidden toggler', async ({ page }) => {
    // Set desktop resolution
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('/');

    // Check site title
    const brand = page.locator('.navbar-brand');
    await expect(brand).toBeVisible();

    // Verify search and theme action buttons are visible
    const actionsGroup = page.locator('.nav-actions-group');
    await expect(actionsGroup).toBeVisible();

    // Verify hamburger menu toggler is hidden on desktop
    const toggler = page.locator('.navbar-toggler');
    await expect(toggler).not.toBeVisible();

    // Check main navigation links
    const homeLink = page.locator('.navbar-nav >> text=Trang chủ');
    await expect(homeLink).toBeVisible();
  });

  // Test mobile layout & toggler behavior
  test('Mobile layout collapses menu, toggles correctly, and displays nested dropdown inline', async ({ page }) => {
    // Set mobile resolution (iPhone 11/12 dimensions)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    // 1. Verify Brand is visible, but the collapsible menu is initially hidden
    const brand = page.locator('.navbar-brand');
    await expect(brand).toBeVisible();

    const collapseMenu = page.locator('#navbarNav');
    await expect(collapseMenu).not.toBeVisible();

    // 2. Verify hamburger toggler is visible on mobile
    const toggler = page.locator('.navbar-toggler');
    await expect(toggler).toBeVisible();

    // Take screenshot of collapsed mobile layout
    await page.screenshot({ path: 'tests/screenshots/mobile-collapsed.png' });

    // 3. Click the toggler to expand the menu
    await toggler.click();
    
    // Wait for the collapse animation to finish
    await page.waitForTimeout(500);
    await expect(collapseMenu).toBeVisible();

    // Take screenshot of expanded mobile layout
    await page.screenshot({ path: 'tests/screenshots/mobile-expanded.png' });

    // 4. Verify vertical layout on mobile (items should wrap/stack vertically)
    const navList = page.locator('.navbar-nav');
    await expect(navList).toHaveCSS('flex-direction', 'column');

    // 5. Test Tools dropdown behavior in mobile view
    const toolsToggle = page.locator('#toolsDropdown');
    await expect(toolsToggle).toBeVisible();

    const dropdownMenu = page.locator('.dropdown-menu[aria-labelledby="toolsDropdown"]');
    await expect(dropdownMenu).not.toBeVisible();

    // Click to open dropdown
    await toolsToggle.click();
    await page.waitForTimeout(300);

    // Verify dropdown menu displays block inline (position static)
    await expect(dropdownMenu).toBeVisible();
    await expect(dropdownMenu).toHaveCSS('position', 'static');

    // Take screenshot of expanded dropdown on mobile
    await page.screenshot({ path: 'tests/screenshots/mobile-expanded-dropdown.png' });

    // 6. Verify that it contains expected links, e.g., "Tạo số ngẫu nhiên"
    const randomNumberLink = page.locator('.dropdown-item >> text=Tạo số ngẫu nhiên');
    await expect(randomNumberLink).toBeVisible();
  });

  test('Mobile navigation actions keep labels visible when icon fonts fail to load', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('analytics_consent', 'denied');
      localStorage.setItem('theme', 'dark');
    });
    await page.route('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/**', (route) => route.abort());
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.locator('body')).not.toHaveClass(/i18n-loading/);

    const layout = await page.evaluate(() => {
      const menu = document.querySelector('#navbarNav');
      menu.classList.add('show');
      menu.style.setProperty('display', 'block', 'important');
      const installButton = document.querySelector('#pwa-install-btn');
      installButton.hidden = false;
      installButton.style.display = 'inline-flex';
      const actionGroup = document.querySelector('.nav-actions-group');
      const labels = [
        '.navbar-search-btn .nav-action-label-mobile[data-i18n="palette.search"]',
        '#dark-mode-toggle .nav-action-label-mobile[data-i18n="footer.toggle_theme"]',
        '#pwa-install-btn .nav-action-label-mobile[data-i18n="pwa.install"]'
      ].map((selector) => {
        const label = document.querySelector(selector);
        const rect = label.getBoundingClientRect();
        const style = getComputedStyle(label);
        return {
          text: label.textContent.trim(),
          visible: style.display !== 'none' && style.visibility === 'visible' && rect.width > 0 && rect.height > 0
        };
      });
      const buttons = [...actionGroup.querySelectorAll('button')];
      return {
        menuVisible: getComputedStyle(menu).display !== 'none' && menu.getBoundingClientRect().height > 0,
        direction: getComputedStyle(actionGroup).flexDirection,
        labels,
        shadows: buttons.map((button) => getComputedStyle(button).boxShadow),
        buttonBoxes: buttons.map((button) => {
          const rect = button.getBoundingClientRect();
          return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
        })
      };
    });
    expect(layout.menuVisible).toBe(true);
    expect(layout.direction).toBe('column');
    expect(layout.labels.every((label) => label.visible && label.text.length > 0)).toBe(true);
    expect(layout.shadows).toEqual(['none', 'none', 'none']);
    for (let index = 1; index < layout.buttonBoxes.length; index++) {
      const previous = layout.buttonBoxes[index - 1];
      const current = layout.buttonBoxes[index];
      expect(Math.abs(previous.width - current.width)).toBeLessThanOrEqual(1);
      expect(current.y - previous.y - previous.height).toBeGreaterThanOrEqual(8);
      expect(current.x + current.width).toBeLessThanOrEqual(375);
    }
  });

  test('Clock control buttons have clear separation on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const formatButton = page.locator('#toggle-format');
    const secondsButton = page.locator('#toggle-seconds');
    await expect(formatButton).toBeVisible();
    await expect(secondsButton).toBeVisible();

    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 812 });
      const [formatBox, secondsBox] = await Promise.all([
        formatButton.boundingBox(),
        secondsButton.boundingBox()
      ]);
      expect(formatBox).not.toBeNull();
      expect(secondsBox).not.toBeNull();
      expect(secondsBox.y - formatBox.y - formatBox.height).toBeGreaterThanOrEqual(8);
      expect(formatBox.x + formatBox.width).toBeLessThanOrEqual(width);
      expect(secondsBox.x + secondsBox.width).toBeLessThanOrEqual(width);
    }

    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: 'test-results/mobile-clock-controls.png' });
  });

  test('Countdown control hover effect stays above adjacent controls', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('analytics_consent', 'denied'));
    await page.setViewportSize({ width: 1280, height: 1200 });
    await page.goto('/');

    const timerButton = page.locator('#start-timer');
    await timerButton.hover();
    await expect(timerButton).toHaveCSS('z-index', '1');
  });

  test('Countdown heading keeps a clear gap between its icon and label', async ({ page }) => {
    await page.goto('/');

    const heading = page.locator('h3').filter({
      has: page.locator('[data-i18n="timer.countdown"]')
    });
    const icon = await heading.locator('i').boundingBox();
    const label = await heading.locator('span[data-i18n="timer.countdown"]').boundingBox();

    expect(icon).not.toBeNull();
    expect(label).not.toBeNull();
    expect(label.x - icon.x - icon.width).toBeGreaterThanOrEqual(8);
  });

  test('Clicking a day on the calendar opens the details modal with traditional good/bad day information', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('/');

    // Wait for the calendar to render
    const dayLink = page.locator('.calendar-day-link').first();
    await expect(dayLink).toBeVisible();

    // Click on the first day
    await dayLink.click();

    // Wait for the modal to open
    const modal = page.locator('#dateDetailsModal');
    await expect(modal).toBeVisible();

    // Check if the Can Chi of the day and evaluations are rendered
    const dayStatus = modal.locator('.date-card >> text=Đánh giá ngày');
    await expect(dayStatus).toBeVisible();

    // Take screenshot of the date details modal
    await page.screenshot({ path: 'tests/screenshots/desktop-date-details-modal.png' });
  });

  test('Year calendar month-open buttons remain square without blurred shadows', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('analytics_consent', 'denied');
      localStorage.setItem('theme', 'dark');
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/yearly-calendar/?year=2026');

    const openMonthButton = page.locator('.year-month-card .card-header .btn-outline-primary').first();
    await expect(openMonthButton).toBeVisible();

    const box = await openMonthButton.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
    expect(box.width).toBeGreaterThanOrEqual(40);
    await expect(openMonthButton).toHaveCSS('box-shadow', 'none');
  });

  test('Date details modal uses its header X as the only close button', async ({ page }) => {
    await page.goto('/');
    const closeControls = await page.evaluate(() => {
      window.CalendarCore.showDateDetails(30, 11, 2026);
      const modal = document.getElementById('dateDetailsModal');
      return {
        headerX: Boolean(modal.querySelector('.modal-header .btn-close[data-bs-dismiss="modal"]')),
        footerClose: Boolean(modal.querySelector('#dateCloseBtn'))
      };
    });

    expect(closeControls.headerX).toBe(true);
    expect(closeControls.footerClose).toBe(false);
  });

  test('Day details text meets WCAG AA contrast in dark mode', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.evaluate(() => window.CalendarCore.showDateDetails(30, 11, 2026));

    const modal = page.locator('#dateDetailsModal');
    await expect(modal).toHaveCount(1);

    const contrastRatios = await page.evaluate(() => {
      const container = document.getElementById('dateDetailsModal');
      const parseColor = (value) => {
        const [red, green, blue, alpha = 1] = value.match(/[\d.]+/g).map(Number);
        return { red, green, blue, alpha };
      };
      const composite = (foreground, background) => ({
        red: foreground.red * foreground.alpha + background.red * (1 - foreground.alpha),
        green: foreground.green * foreground.alpha + background.green * (1 - foreground.alpha),
        blue: foreground.blue * foreground.alpha + background.blue * (1 - foreground.alpha),
        alpha: 1
      });
      const luminance = ({ red, green, blue }) => {
        const linearize = (channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
      };
      const elements = container.querySelectorAll(
        '.fw-bold.text-body, .bg-success-subtle .text-success, .bg-danger-subtle .text-danger'
      );

      return [...elements].map((element) => {
        let background = { red: 0, green: 0, blue: 0, alpha: 0 };
        const ancestors = [];
        for (let node = element; node && node !== container; node = node.parentElement) {
          ancestors.push(node);
        }
        ancestors.reverse().forEach((node) => {
          const color = parseColor(getComputedStyle(node).backgroundColor);
          if (color.alpha > 0) background = composite(color, background);
        });

        const foregroundColor = getComputedStyle(element).color;
        const foreground = parseColor(foregroundColor);
        const foregroundLuminance = luminance(foreground);
        const backgroundLuminance = luminance(background);
        return {
          text: element.textContent.trim(),
          foregroundColor,
          backgroundColor: `rgb(${background.red}, ${background.green}, ${background.blue})`,
          ratio: (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
            / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
        };
      });
    });

    expect(contrastRatios).toHaveLength(4);
    expect(contrastRatios.every(({ ratio }) => ratio >= 4.5), `Contrast details: ${JSON.stringify(contrastRatios)}`).toBe(true);
  });
});
