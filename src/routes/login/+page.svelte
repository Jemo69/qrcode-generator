<script lang="ts">
	import type { PageProps } from './$types';
	import AuthShell from '../../lib/components/AuthShell.svelte';
	import PasswordField from '../../lib/components/PasswordField.svelte';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Log in — QR/Studio</title>
</svelte:head>

<AuthShell
	mode="login"
	title="Log in"
	subtitle="Sign in to create QR codes, manage campaigns, and view your scan stats."
	redirectTo={data.redirectTo}
>
	<form method="POST">
		<input type="hidden" name="redirectTo" value={data.redirectTo} />
		{#if form && 'message' in form && form.message}
			<p class="error" role="alert">{form.message}</p>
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
		<PasswordField
			id="password"
			name="password"
			label="Password"
			autocomplete="current-password"
			placeholder="Your password"
		/>
		<button class="auth-submit" type="submit">Log in</button>
	</form>
</AuthShell>
