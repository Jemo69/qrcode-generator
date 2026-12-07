<script lang="ts">
	import favicon from '../lib/assets/favicon.svg';
	import { page } from '$app/state';
	import '../app.css';

	let { children } = $props();
	let scrolled = $state(false);

	const links = [
		{ href: '/', label: 'Generator' },
		{ href: '/campaigns', label: 'Campaigns' },
		{ href: '/codes', label: 'QR codes' }
	];

	function isCurrent(href: string): boolean {
		return (
			page.url.pathname === href ||
			(href === '/codes' && page.url.pathname.startsWith('/codes/'))
		);
	}

	$effect(() => {
		const update = () => (scrolled = window.scrollY > 8);
		window.addEventListener('scroll', update, { passive: true });
		update();
		return () => window.removeEventListener('scroll', update);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="topbar" class:scrolled>
	<a class="brand" href="/">QR<span class="slash">/</span>Studio</a>
	<nav>
		{#each links as link}
			<a
				class:active={isCurrent(link.href)}
				aria-current={isCurrent(link.href) ? 'page' : undefined}
				href={link.href}>{link.label}</a
			>
		{/each}
	</nav>
</header>

<main>
	{@render children()}
</main>

<footer class="site">Scans are logged anonymously. No IP addresses or personal data collected.</footer>
