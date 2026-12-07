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

<div class="masthead">
	<h1>QR codes</h1>
	<p>Every code has its own ID, short link, and scan count. Open one to download its files or read its history.</p>
</div>

<div class="stat-grid">
	<div class="card"><strong>{data.overview.codes}</strong><span>QR codes</span></div>
	<div class="card"><strong>{data.overview.scans}</strong><span>Scans logged</span></div>
	<div class="card"><strong>{data.overview.visitors}</strong><span>Anonymous visitors</span></div>
	<div class="card"><strong>{data.overview.campaigns}</strong><span>Active campaigns</span></div>
</div>

{#if data.codes.length === 0}
	<p class="hint">No codes yet. Create one in the generator.</p>
{:else}
	<section class="panel">
		<div class="table-scroll">
		<table>
			<thead>
				<tr><th>Label</th><th>ID</th><th>Type</th><th>Campaign</th><th>Scans</th><th>Created</th></tr>
			</thead>
			<tbody>
				{#each data.codes as code}
					<tr>
						<td><a href={`/codes/${code.id}`} title={code.label}>{code.label}</a></td>
						<td><a href={`/codes/${code.id}`}><code>{code.id}</code></a></td>
						<td>{code.type}</td>
						<td>{code.campaign_name ?? 'None'}</td>
						<td>{code.scans}</td>
						<td>{new Date(code.created_at).toLocaleString()}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		</div>
		<p class="hint scroll-hint">Swipe the table sideways to see all columns.</p>
	</section>
{/if}

<h2 class="section-title">Recent scans</h2>
{#if data.recent.length === 0}
	<p class="hint">No scans yet.</p>
{:else}
	<section class="panel">
		<div class="table-scroll">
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
		<p class="hint scroll-hint">Swipe the table sideways to see all columns.</p>
	</section>
{/if}

<section class="panel">
	<h2>Local stats</h2>
	<button class="secondary" onclick={() => (showLocal = !showLocal)}>
	{showLocal ? 'Hide local stats' : 'Show local stats'}
</button>
{#if showLocal}
	<div class="local-stats">
	<div class="stat-grid">
		<div class="card"><strong>{local.generated}</strong><span>Generated in this browser</span></div>
		<div class="card"><strong>{local.downloads}</strong><span>Downloads in this browser</span></div>
	</div>
	<h3>By type</h3>
	{#if Object.keys(local.byType).length}
		<ul>
			{#each Object.entries(local.byType) as [type, count]}
				<li>{type}: {count}</li>
			{/each}
		</ul>
	{:else}
		<p class="hint">Nothing yet.</p>
	{/if}
	<h3>Recent generations</h3>
	{#if local.history.length}
		<ul>
			{#each local.history as item}
				<li>{item.type}: {item.preview} · {new Date(item.time).toLocaleString()}</li>
			{/each}
		</ul>
	{:else}
		<p class="hint">Nothing yet.</p>
	{/if}
	<button class="danger" onclick={clear}>Clear stats</button>
	<p class="hint">These counts live in localStorage only. No server or personal data involved.</p>
	</div>
	{/if}
</section>
