<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign up — QR/Studio</title>
</svelte:head>

<div class="masthead">
	<h1>Sign up</h1>
	<p>Create an account to save your QR codes, campaigns, and scan history.</p>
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
				autocomplete="new-password"
				minlength="8"
				placeholder="At least 8 characters"
				required
			/>
		</div>
		<div class="field">
			<label for="confirmPassword">Confirm password</label>
			<input
				id="confirmPassword"
				name="confirmPassword"
				type="password"
				autocomplete="new-password"
				minlength="8"
				placeholder="Repeat your password"
				required
			/>
		</div>
		<button type="submit">Create account</button>
	</form>
	<p class="hint auth-switch">
		Already have an account? <a href="/login">Log in</a>
	</p>
</section>
