<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Log in — QR/Studio</title>
</svelte:head>

<div class="masthead">
	<h1>Log in</h1>
	<p>Sign in to create QR codes, manage campaigns, and view your scan stats.</p>
</div>

<section class="panel auth-panel">
	<form method="POST">
		<input type="hidden" name="redirectTo" value={data.redirectTo} />
		{#if form && 'message' in form && form.message}
			<p class="error">{form.message}</p>
		{/if}
		<div class="field">
			<label for="email">Email</label>
			<input
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				value={form && 'email' in form ? (form.email ?? '') : ''}
				placeholder="you@example.com"
				required
			/>
		</div>
		<div class="field">
			<label for="password">Password</label>
			<input
				id="password"
				name="password"
				type="password"
				autocomplete="current-password"
				placeholder="Your password"
				required
			/>
		</div>
		<button type="submit">Log in</button>
	</form>
	<p class="hint auth-switch">
		Don't have an account? <a href="/signup">Sign up</a>
	</p>
</section>
