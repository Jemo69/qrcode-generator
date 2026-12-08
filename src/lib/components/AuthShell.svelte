<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		mode,
		title,
		subtitle,
		redirectTo = '/',
		children
	}: {
		mode: 'login' | 'signup';
		title: string;
		subtitle: string;
		redirectTo?: string;
		children: Snippet;
	} = $props();

	let query = $derived(
		redirectTo && redirectTo !== '/' ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''
	);
</script>

<div class="masthead">
	<h1>{title}</h1>
	<p>{subtitle}</p>
</div>

<div class="grid">
	<section class="panel">
		{@render children()}

		<p class="hint auth-switch">
			{#if mode === 'login'}
				Don't have an account? <a href={`/signup${query}`}>Sign up</a>
			{:else}
				Already have an account? <a href={`/login${query}`}>Log in</a>
			{/if}
		</p>
	</section>

	<aside class="panel stage auth-stage">
		<div class="auth-preview">
			<svg
				class="auth-qr-tile"
				viewBox="0 0 21 21"
				shape-rendering="crispEdges"
				aria-hidden="true"
			>
				<path
					fill="currentColor"
					d="M0 0h7v7H0zm1 1v5h5V1zm1 1h3v3H2zm12-2h7v7h-7zm1 1v5h5V1zm1 1h3v3h-3zM0 14h7v7H0zm1 1v5h5v-5zm1 1h3v3H2zM9 0h2v2H9zm0 4h3v2H9zm3 2h2v2h-2zm-3 3h3v3H9zm5 0h2v2h-2zm3 0h4v2h-4zm-8 4h2v2H9zm3 2h3v2h-3zm4-1h2v3h-2zm3 1h2v5h-2zm-7 3h3v2h-3zm4 0h2v2h-2z"
				/>
			</svg>
			<div class="auth-preview-copy">
				<h2>Your QR workspace</h2>
				<p>Every code, campaign, and scan count stays private to your account.</p>
			</div>
		</div>

		<ul class="auth-points">
			<li>
				<strong>Dynamic campaigns</strong>
				<span>Group printed QR codes under one campaign and log every scan before it reaches the destination.</span>
			</li>
			<li>
				<strong>Logo-safe error correction</strong>
				<span>Overlay church or custom logos with automatic high error correction.</span>
			</li>
			<li>
				<strong>Anonymous scan stats</strong>
				<span>Public scan links stay open to visitors while your dashboard stays yours.</span>
			</li>
		</ul>
	</aside>
</div>
