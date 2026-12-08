<script lang="ts">
	import type { PageProps } from './$types';
	import AuthShell from '../../lib/components/AuthShell.svelte';
	import PasswordField from '../../lib/components/PasswordField.svelte';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Sign up — QR/Studio</title>
</svelte:head>

<AuthShell
	mode="signup"
	title="Sign up"
	subtitle="Create an account to save your QR codes, campaigns, and scan history."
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
			autocomplete="new-password"
			minlength={8}
			placeholder="8+ characters"
		/>
		<PasswordField
			id="confirmPassword"
			name="confirmPassword"
			label="Confirm password"
			autocomplete="new-password"
			minlength={8}
			placeholder="Repeat password"
		/>
		<button class="auth-submit" type="submit">Create account</button>
	</form>
</AuthShell>
