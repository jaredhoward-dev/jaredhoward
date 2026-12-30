import { test, expect } from '@playwright/test';

// /work/ is a grid of showcase cards, each led by a real screenshot from
// static/work/. None of what matters about it is visible to `pnpm check` or
// Vitest: whether the pictures actually load from the built site, whether the
// lead card spans the row, whether the grid collapses on a phone.

test.describe('home page selected work', () => {
	test('the three cards lead /work/ and show screenshots that loaded', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/work/', { waitUntil: 'networkidle' });
		const leading = (await page.locator('.work-showcase h2').allTextContents()).slice(0, 3);

		await page.goto('/', { waitUntil: 'networkidle' });
		const cards = page.locator('.work-card');
		await expect(cards).toHaveCount(3);
		expect(await cards.locator('h3').allTextContents()).toEqual(leading);

		for (let i = 0; i < 3; i++) {
			const img = cards.nth(i).locator('.work-preview img');
			// Lazy: bring it into view and wait for real pixels (a 404 leaves 0).
			await img.scrollIntoViewIfNeeded();
			await expect
				.poll(() => img.evaluate((el: HTMLImageElement) => (el.complete ? el.naturalWidth : 0)), {
					message: `${leading[i]}: screenshot did not load`
				})
				.toBeGreaterThan(0);
			// Fills the panel rather than sitting at its intrinsic size.
			const [panel, picture] = await Promise.all([
				cards.nth(i).locator('.work-preview').boundingBox(),
				img.boundingBox()
			]);
			expect(Math.abs(panel!.width - picture!.width)).toBeLessThan(4);
			expect(Math.abs(panel!.height - picture!.height)).toBeLessThan(4);
		}
	});
});

test.describe('/work/ showcase cards', () => {
	test('every card shows a picture that actually loaded', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/work/', { waitUntil: 'networkidle' });

		const cards = page.locator('.work-showcase');
		const count = await cards.count();
		expect(count, 'expected the full project list, not the home trio').toBeGreaterThan(3);

		let pictures = 0;
		for (let i = 0; i < count; i++) {
			const card = cards.nth(i);
			const name = (await card.locator('h2').textContent())?.trim();
			const img = card.locator('.work-showcase-media img');
			if ((await img.count()) === 0) {
				// No screenshot: the drawn panel must be there instead, never a gap.
				await expect(card.locator('.work-showcase-media svg'), `${name} has no picture`).toBeVisible();
				continue;
			}
			pictures += 1;
			// All but the first are loading="lazy", so bring each one into view
			// and wait for real pixels. A 404 leaves naturalWidth at 0.
			await img.scrollIntoViewIfNeeded();
			await expect
				.poll(() => img.evaluate((el: HTMLImageElement) => (el.complete ? el.naturalWidth : 0)), {
					message: `${name}: screenshot did not load`
				})
				.toBeGreaterThan(0);
			expect((await img.getAttribute('alt'))?.length ?? 0, `${name}: empty alt`).toBeGreaterThan(30);
		}
		expect(pictures, 'no card carries a screenshot at all').toBeGreaterThan(0);
	});

	test('the first project spans the row; the rest sit two-up', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/work/', { waitUntil: 'networkidle' });

		const boxes = await page.$$eval('.work-showcase', (els) =>
			els.slice(0, 3).map((el) => {
				const r = el.getBoundingClientRect();
				return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width) };
			})
		);
		const grid = await page.$eval('.work-cards', (el) => Math.round(el.getBoundingClientRect().width));

		expect(boxes[0].width, 'the lead card should span the grid').toBe(grid);
		// Wider than the 68ch reading column: the page really did go full width.
		expect(grid).toBeGreaterThan(900);
		expect(boxes[1].top, 'cards two and three should share a row').toBe(boxes[2].top);
		expect(boxes[2].left).toBeGreaterThan(boxes[1].left + boxes[1].width - 1);

		// Inside the lead card the picture sits beside the copy, not above it.
		const lead = await page.$eval('.work-showcase-lead', (el) => {
			const media = el.querySelector('.work-showcase-media')!.getBoundingClientRect();
			const body = el.querySelector('.work-showcase-body')!.getBoundingClientRect();
			return { mediaRight: Math.round(media.right), bodyLeft: Math.round(body.left) };
		});
		expect(lead.bodyLeft).toBeGreaterThanOrEqual(lead.mediaRight);
	});

	test('the grid is one column on a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/work/', { waitUntil: 'networkidle' });

		const boxes = await page.$$eval('.work-showcase', (els) =>
			els.slice(0, 3).map((el) => {
				const r = el.getBoundingClientRect();
				return { left: Math.round(r.left), top: Math.round(r.top), bottom: Math.round(r.bottom) };
			})
		);
		expect(boxes[1].left).toBe(boxes[0].left);
		expect(boxes[2].left).toBe(boxes[0].left);
		expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom);
		expect(boxes[2].top).toBeGreaterThanOrEqual(boxes[1].bottom);
	});

	test('wheel-scrolling makes progress to the foot of the page', async ({ page }) => {
		// /work/ used to be covered by scroll.spec.ts as a rail page. It has no
		// rail now, but it is the tallest image-heavy page, so keep the claim.
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/work/', { waitUntil: 'networkidle' });

		const positions: number[] = [];
		for (let i = 0; i < 30; i++) {
			await page.mouse.wheel(0, 300);
			await page.waitForTimeout(120);
			positions.push(await page.evaluate(() => Math.round(window.scrollY)));
		}
		const backward = positions.filter((y, i) => i > 0 && y < positions[i - 1] - 2);
		expect(backward, `scroll went backwards: ${positions.join(', ')}`).toEqual([]);
		expect(positions.at(-1) ?? 0).toBeGreaterThan(1500);
	});

	test('a project anchor lands on its card heading', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto('/work/#flakey', { waitUntil: 'networkidle' });
		await expect(page.locator('h2#flakey')).toBeInViewport();
	});
});
