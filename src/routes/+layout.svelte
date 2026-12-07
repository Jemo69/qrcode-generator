<script lang="ts">
	import favicon from '../lib/assets/favicon.svg';
	import { page } from '$app/state';
	import '../app.css';

	let { children } = $props();

	const links = [
		{ href: '/', label: 'Generator' },
		{ href: '/campaigns', label: 'Campaigns' },
		{ href: '/codes', label: 'QR codes' }
	];
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="topbar">
	<strong>QR Code Generator</strong>
	<nav>
		{#each links as link}
			<a class:active={page.url.pathname === link.href} href={link.href}>{link.label}</a>
		{/each}
	</nav>
</header>

<main>
	{@render children()}
</main>
