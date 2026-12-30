#!/usr/bin/env node
// Re-captures the /work/ card screenshots for the projects that have a public
// live site, into static/work/<slug>.webp (1600x1000, 16:10).
//
//   pnpm capture:work            every site below
//   pnpm capture:work threkir    just the named slugs
//
// Needs `pnpm exec playwright install chromium` once and ImageMagick 7
// (`magick`) on PATH. The projects with no public page to capture (a sign-in
// wall, or nothing hosted) are captured by hand from a local run; how each one
// was made is in docs/work-screenshots.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'static', 'work');

/** `dismiss` is the exact name of the consent banner's reject button, if any. */
const SITES = [
	{ slug: 'threkir', url: 'https://threkir.com', dismiss: 'Reject' },
	{ slug: 'feohledger', url: 'https://feohledger.com', dismiss: 'Reject non-essential' },
	{ slug: 'ic-wbt', url: 'https://icwbt.jaredhoward.com' },
	{ slug: 'viva-vere', url: 'https://vivavere.com' },
	{ slug: 'meryl-green-designs', url: 'https://merylgreendesigns.com' }
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((slug) => !SITES.some((site) => site.slug === slug));
if (unknown.length > 0) {
	console.error(`unknown slug(s): ${unknown.join(', ')}. Known: ${SITES.map((s) => s.slug).join(', ')}`);
	process.exit(1);
}
const sites = wanted.length > 0 ? SITES.filter((site) => wanted.includes(site.slug)) : SITES;

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-shots-'));
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
let failed = false;

try {
	for (const site of sites) {
		const page = await browser.newPage({
			viewport: { width: 1280, height: 800 },
			deviceScaleFactor: 2,
			colorScheme: 'light',
			reducedMotion: 'reduce'
		});
		try {
			const response = await page.goto(site.url, { waitUntil: 'networkidle', timeout: 45_000 });
			if (!response || !response.ok()) {
				throw new Error(`HTTP ${response ? response.status() : 'no response'}`);
			}
			if (site.dismiss) {
				// A missing banner is a failure, not a shrug: a banner that was renamed
				// would otherwise be photographed into the card.
				await page.getByRole('button', { name: site.dismiss, exact: true }).click({ timeout: 8_000 });
			}
			await page.waitForTimeout(1_000);
			const png = path.join(tmpDir, `${site.slug}.png`);
			await page.screenshot({ path: png });
			const webp = path.join(outDir, `${site.slug}.webp`);
			execFileSync('magick', [png, '-resize', '1600x1000', '-quality', '82', webp]);
			console.log(`${site.slug}: ${path.relative(rootDir, webp)} (${fs.statSync(webp).size} bytes)`);
		} catch (error) {
			failed = true;
			console.error(`${site.slug}: FAILED, existing file left as is: ${error.message.split('\n')[0]}`);
		} finally {
			await page.close();
		}
	}
} finally {
	await browser.close();
	fs.rmSync(tmpDir, { recursive: true, force: true });
}

process.exit(failed ? 1 : 0);
