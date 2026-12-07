<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<h1>Campaigns</h1>
<p class="hint">A campaign owns a redirect link. QR codes created with a campaign log scans and send visitors there.</p>

<div class="grid">
	<section class="panel">
		<h2>New campaign</h2>
		<form method="POST" action="?/create">
			{#if form && 'message' in form && form.message}
				<p class="error">{form.message}</p>
			{/if}
			<div class="field">
				<label for="name">Name</label>
				<input id="name" name="name" type="text" placeholder="Sunday service" required />
			</div>
			<div class="field">
				<label for="targetUrl">Redirect link</label>
				<input id="targetUrl" name="targetUrl" type="url" placeholder="https://example.com/sunday" required />
			</div>
			<button type="submit">Create campaign</button>
		</form>
	</section>

	<section class="panel">
		<h2>Campaign list</h2>
		{#if data.campaigns.length === 0}
			<p class="hint">No campaigns yet.</p>
		{:else}
			<table>
				<thead><tr><th>Name</th><th>Redirect</th><th>Codes</th><th>Scans</th><th></th></tr></thead>
				<tbody>
					{#each data.campaigns as campaign}
						<tr>
							<td>{campaign.name}{campaign.archived ? ' (archived)' : ''}</td>
							<td><a href={campaign.target_url}>{campaign.target_url}</a></td>
							<td>{campaign.codes}</td>
							<td>{campaign.scans}</td>
							<td>
								{#if !campaign.archived}
									<form method="POST" action="?/archive">
										<input type="hidden" name="id" value={campaign.id} />
										<button class="danger" type="submit">Archive</button>
									</form>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</section>
</div>
