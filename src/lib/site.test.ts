import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, type Project } from './site';

const routesDir = resolve(dirname(fileURLToPath(import.meta.url)), '../routes');
const staticDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../static');

describe('site metadata', () => {
	it('has an https apex URL with no trailing slash', () => {
		expect(site.url).toBe('https://jaredhoward.com');
	});

	it('exposes a role for the sidebar identity rail', () => {
		expect(site.role.length).toBeGreaterThan(0);
	});

	it('lists routes as absolute, trailing-slash paths (home excepted)', () => {
		for (const route of site.routes) {
			expect(route.startsWith('/')).toBe(true);
			if (route !== '/') {
				expect(route.endsWith('/')).toBe(true);
			}
		}
	});

	it('has no duplicate routes', () => {
		expect(new Set(site.routes).size).toBe(site.routes.length);
	});

	it('every sidebar nav target is a known route', () => {
		for (const link of site.nav) {
			expect(site.routes).toContain(link.href);
		}
	});

	it('every footer link target is a known route', () => {
		for (const link of site.footer) {
			expect(site.routes).toContain(link.href);
		}
	});

	it('lists the Social Publisher home and policy pages in the sitemap, not in nav or footer', () => {
		const social = ['/social/', '/social/privacy/', '/social/data-deletion/', '/social/terms/'];
		for (const route of social) {
			expect(site.routes).toContain(route);
			expect(site.nav.some((link) => link.href === route)).toBe(false);
			expect(site.footer.some((link) => link.href === route)).toBe(false);
		}
	});

	it('every listed route has a page under src/routes/', () => {
		for (const route of site.routes) {
			const page = resolve(routesDir, `.${route}`, '+page.svelte');
			expect(existsSync(page), `${route} has no ${page}`).toBe(true);
		}
	});

	it('every project links to an https GitHub repo and lists a tech stack', () => {
		expect(site.projects.length).toBeGreaterThan(0);
		for (const project of site.projects) {
			expect(project.name.length).toBeGreaterThan(0);
			expect(project.repo).toMatch(/^https:\/\/github\.com\//);
			expect(project.blurb.length).toBeGreaterThan(0);
			expect(project.tech.length).toBeGreaterThan(0);
			if (project.url !== undefined) {
				expect(project.url).toMatch(/^https:\/\//);
			}
		}
	});

	it('flags exactly three featured projects, matching the home page trio', () => {
		const featured = site.projects.filter((project) => project.featured);
		expect(featured).toHaveLength(3);
		// Every featured project is also in the full list /work/ renders — the
		// home page is a subset of that page, never a separate source of truth.
		for (const project of featured) {
			expect(site.projects).toContain(project);
		}
		// The trio is the top of the /work/ order, so the two pages lead with
		// the same projects.
		expect(featured).toEqual(site.projects.slice(0, 3));
	});

	it('exposes a /work/ route for the projects the home page does not feature', () => {
		expect(site.routes).toContain('/work/');
		expect(site.nav.some((link) => link.href === '/work/')).toBe(true);
		// The point of the page: there is work beyond the featured trio.
		expect(site.projects.length).toBeGreaterThan(3);
	});

	it('derives unique /work/ anchor slugs from project names', () => {
		const slugs = site.projects.map((project) =>
			project.name
				.toLowerCase()
				.replace(/[^\w\s-]/g, '')
				.trim()
				.replace(/[\s_]+/g, '-')
		);
		expect(new Set(slugs).size).toBe(slugs.length);
		for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
	});

	it('every project carries the fields the landing-page work card renders', () => {
		const treatments = ['analytics', 'storefront', 'ledger', 'mobile', 'terminal', 'engine'];
		for (const project of site.projects) {
			expect(project.kind.length).toBeGreaterThan(0);
			expect(project.cardBlurb.length).toBeGreaterThan(0);
			// The card gives the blurb roughly two lines; the long one is too long.
			expect(project.cardBlurb.length).toBeLessThanOrEqual(140);
			expect(project.tech.length).toBeGreaterThanOrEqual(3);
			expect(treatments).toContain(project.thumb);
		}
	});

	it('points every /work/ screenshot at a committed file, with alt text', () => {
		const shots = (site.projects as readonly Project[]).flatMap((project) =>
			project.shot ? [project.shot] : []
		);
		// The page is built around them: if this drops to zero the cards have
		// silently gone back to drawings.
		expect(shots.length).toBeGreaterThan(0);
		for (const shot of shots) {
			expect(shot.src).toMatch(/^\/work\/[a-z0-9-]+\.webp$/);
			const file = resolve(staticDir, `.${shot.src}`);
			expect(existsSync(file), `${shot.src} has no file at ${file}`).toBe(true);
			// Says what the picture shows; "screenshot" alone would not.
			expect(shot.alt.length).toBeGreaterThan(30);
		}
		// One file per project: a copy-pasted src would show the wrong product.
		expect(new Set(shots.map((shot) => shot.src)).size).toBe(shots.length);
	});

	it('features exactly the three projects the landing-page work row shows', () => {
		expect(site.projects.filter((project) => project.featured)).toHaveLength(3);
	});

	it('exposes the profile links the landing-page footer and menu use', () => {
		expect(site.github).toMatch(/^https:\/\/github\.com\//);
		expect(site.email).toMatch(/^[^@\s]+@jaredhoward\.com$/);
	});
});
