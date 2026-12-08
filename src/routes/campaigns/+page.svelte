<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<div class="masthead">
	<h1>Campaigns</h1>
	<p>Group tracked QR codes under a campaign to see combined scan counts.</p>
</div>

<div class="grid">
	<section class="panel wide">
		<h2>New campaign</h2>
		<form method="POST" action="?/create">
			{#if form && 'message' in form && form.message}
				<p class="error">{form.message}</p>
			{/if}
			<div class="field">
				<label for="name">Name</label>
				<input id="name" name="name" type="text" placeholder="Sunday service" required />
			</div>
			<button type="submit">Create campaign</button>
		</form>
	</section>

	<section class="panel wide">
		<h2>Campaign list</h2>
		{#if data.campaigns.length === 0}
			<p class="hint">No campaigns yet.</p>
		{:else}
			<div class="table-scroll">
			<table>
				<thead><tr><th>Name</th><th>Codes</th><th>Scans</th><th><span class="sr-only">Actions</span></th></tr></thead>
				<tbody>
					{#each data.campaigns as campaign}
						<tr>
							<td>{campaign.name}{campaign.archived ? ' (archived)' : ''}</td>
							<td>{campaign.codes}</td>
							<td>{campaign.scans}</td>
							<td class="action-cell">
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
			</div>
			<p class="hint scroll-hint">Swipe the table sideways to see all columns.</p>
		{/if}
	</section>
</div>
