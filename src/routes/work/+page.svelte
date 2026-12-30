<script lang="ts">
	import { site } from '#lib/site.ts';
	import WorkThumb from '#lib/components/WorkThumb.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// The home page shows three projects, matching the reference composition.
	// This page is where the rest live, and where every project's long
	// `blurb` and full `tech` list are actually rendered — the home cards use
	// the short `cardBlurb` and the first three technologies only.
	//
	// Each project is a card led by a real screenshot (`project.shot`); one
	// with nothing honest to photograph keeps its drawn `thumb`. The first
	// project in `site.projects` gets the wide lead card. The page runs the
	// full width of the layout, so it carries no SectionRail: nine cards with
	// their names in 22px type are their own index.
	const slug = (name: string) =>
		name
			.toLowerCase()
			.replace(/[^\w\s-]/g, '')
			.trim()
			.replace(/[\s_]+/g, '-');
</script>

<svelte:head>
	<title>Work | Jared Howard</title>
	<meta
		name="description"
		content="Public projects by Jared Howard — test tooling, e-commerce, small-business sites, internal tools, mobile, water modelling, scientific computing and a game engine."
	/>
</svelte:head>

<article class="prose prose-wide">
	<header class="prose-header">
		<h1>Work</h1>
	</header>

	<div class="post-content">
		<p>
			Public projects, each with its source on GitHub. They span the range I actually work
			across — test tooling and CI, e-commerce, small-business sites, internal business apps,
			mobile, water modelling, scientific computing, and a game engine — rather than one
			narrow stack repeated for every project.
		</p>
	</div>

	<ul class="work-cards">
		{#each site.projects as project, index (project.repo)}
			<li class="work-showcase" class:work-showcase-lead={index === 0}>
				<div class="work-showcase-media">
					{#if project.shot}
						<!-- Intrinsic size reserves the box before the file arrives, so
						     the cards below never jump. Only the lead image is above
						     the fold; the rest wait until they are scrolled near. -->
						<img
							src={project.shot.src}
							alt={project.shot.alt}
							width="1600"
							height="1000"
							loading={index === 0 ? 'eager' : 'lazy'}
							decoding="async"
						/>
					{:else}
						<WorkThumb thumb={project.thumb} />
					{/if}
				</div>

				<div class="work-showcase-body">
					<span class="work-kind">{project.kind}</span>
					<h2 id={slug(project.name)}>{project.name}</h2>
					<p>{project.blurb}</p>

					<ul class="chips">
						{#each project.tech as item (item)}
							<li>{item}</li>
						{/each}
					</ul>

					<div class="work-showcase-links">
						<a
							class="card-link"
							href={project.repo}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="{project.name} source on GitHub"
						>
							<Icon name="github" size={16} />
							<span>Source</span>
							<Icon name="arrow" size={15} class="icon-nudge" />
						</a>
						{#if project.url}
							<a
								class="card-link card-link-quiet"
								href={project.url}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Visit the {project.name} live site"
							>
								<span>Live site</span>
								<Icon name="external" size={14} />
							</a>
						{/if}
					</div>
				</div>
			</li>
		{/each}
	</ul>

	<div class="post-content">
		<hr />

		<p>
			Something here close to what you need building? <a href="/contact/">Get in touch</a> — or read
			how I <a href="/services/">work and bill</a>.
		</p>
	</div>
</article>
