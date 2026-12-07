<script lang="ts">
	import type { PageProps } from './$types';
	import { clearLocalStats, loadLocalStats, type LocalStats } from '../../lib/localStats';

	let { data }: PageProps = $props();

	let local = $state<LocalStats>({ generated: 0, downloads: 0, byType: {}, history: [] });
	let showLocal = $state(false);

	$effect(() => {
		local = loadLocalStats();
	});

	function clear() {
		clearLocalStats();
		local = loadLocalStats();
	}
</script>

<h1>QR codes</h1>
<p class="hint">Every code has its own ID and short link. Scan counts come from the server.</p>

<div class="stat-grid">
	<div class="card"><strong>{data.overview.codes}</strong><span>QR codes</span></div>
	<div class="card"><strong>{data.overview.scans}</strong><span>Scans logged</span></div>
	<div class="card"><strong>{data.overview.visitors}</strong><span>Anonymous visitors</span></div>
	<div class="card"><strong>{data.overview.campaigns}</strong><span>Active campaigns</span></div>
</div>

{#if data.codes.length === 0}
	<p class="hint">No codes yet. Create one in the generator.</p>
{:else}
	<div class="card">
		<table>
			<thead>
				<tr><th>Label</th><th>ID</th><th>Type</th><th>Campaign</th><th>Scans</th><th>Created</th></tr>
			</thead>
			<tbody>
				{#each data.codes as code}
					<tr>
						<td><a href={`/codes/${code.id}`}>{code.label}</a></td>
						<td><code>{code.id}</code></td>
						<td>{code.type}</td>
						<td>{code.campaign_name ?? 'None'}</td>
						<td>{code.scans}</td>
						<td>{new Date(code.created_at).toLocaleString()}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<h3>Recent scans</h3>
{#if data.recent.length === 0}
	<p class="hint">No scans yet.</p>
{:else}
	<div class="card">
		<table>
			<thead><tr><th>Code</th><th>Label</th><th>When</th></tr></thead>
			<tbody>
				{#each data.recent as scan}
					<tr>
						<td><a href={`/codes/${scan.code_id}`}><code>{scan.code_id}</code></a></td>
						<td>{scan.label}</td>
						<td>{new Date(scan.scanned_at).toLocaleString()}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<h3>Local stats</h3>
<button class="secondary" onclick={() => (showLocal = !showLocal)}>
	{showLocal ? 'Hide local stats' : 'Show local stats'}
</button>
{#if showLocal}
	<div class="stat-grid">
		<div class="card"><strong>{local.generated}</strong><span>Generated in this browser</span></div>
		<div class="card"><strong>{local.downloads}</strong><span>Downloads in this browser</span></div>
	</div>
	<h4>By type</h4>
	<ul>
		{#each Object.entries(local.byType) as [type, count]}
			<li>{type}: {count}</li>
		{/each}
	</ul>
	<h4>Recent generations</h4>
	<ul>
		{#each local.history as item}
			<li>{item.type}: {item.preview} · {new Date(item.time).toLocaleString()}</li>
		{/each}
	</ul>
	<button class="danger" onclick={clear}>Clear stats</button>
	<p class="hint">These counts live in localStorage only. No server or personal data involved.</p>
{/if}
