<script lang="ts">
	import favicon from '../lib/assets/favicon.svg';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import '../app.css';

	let { data, children }: LayoutProps = $props();
	let scrolled = $state(false);

	const appLinks = [
		{ href: '/', label: 'Generator' },
		{ href: '/campaigns', label: 'Campaigns' },
		{ href: '/codes', label: 'QR codes' }
	];

	const authLinks = [
		{ href: '/login', label: 'Log in' },
		{ href: '/signup', label: 'Sign up' }
	];

	let links = $derived(data.user ? appLinks : authLinks);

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
	<nav aria-label="Primary">
		{#each links as link}
			<a
				class:active={isCurrent(link.href)}
				aria-current={isCurrent(link.href) ? 'page' : undefined}
				href={link.href}>{link.label}</a
			>
		{/each}
		{#if data.user}
			<form method="POST" action="/logout" class="nav-logout">
				<button type="submit" class="nav-link-btn" title={`Signed in as ${data.user.email}`}>
					Log out
				</button>
			</form>
		{/if}
	</nav>
</header>

<main>
	{@render children()}
</main>

<footer class="site">Scans are logged anonymously. No IP addresses or personal data collected.</footer>
