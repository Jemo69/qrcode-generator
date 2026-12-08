<script lang="ts">
	let {
		id,
		name,
		label,
		autocomplete,
		placeholder,
		minlength
	}: {
		id: string;
		name: string;
		label: string;
		autocomplete: 'current-password' | 'new-password';
		placeholder: string;
		minlength?: number;
	} = $props();

	let show = $state(false);
</script>

<div class="field">
	<label for={id}>{label}</label>
	<div class="password-wrap">
		<input
			{id}
			{name}
			type={show ? 'text' : 'password'}
			{autocomplete}
			{minlength}
			{placeholder}
			required
		/>
		<button
			type="button"
			class="password-toggle"
			aria-controls={id}
			aria-label={`${show ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
			onclick={() => (show = !show)}
		>
			{show ? 'Hide' : 'Show'}
		</button>
	</div>
</div>
