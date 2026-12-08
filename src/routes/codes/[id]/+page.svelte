<script lang="ts">
	import type { PageProps } from './$types';
	import { downloadPng, downloadSvg, effectiveEc, loadImage, renderQr, renderSvg, shortLink } from '../../../lib/qr';
	import { recordLocalDownload } from '../../../lib/localStats';

	let { data }: PageProps = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let shortUrl = $state('');
	let logoImage = $state<HTMLImageElement | null>(null);
	let logoData = $state<string | null>(null);
	let message = $state('');

	const code = $derived(data.code);
	const isTracked = $derived(code.tracked !== 0);
	const qrTarget = $derived(isTracked ? shortUrl : code.content);
	const options = $derived({
		fg: code.fg,
		bg: code.bg,
		modules: code.modules,
		ec: code.ec,
		logo: code.logo,
		logoImage
	});

	$effect(() => {
		shortUrl = shortLink(code.id, window.location.origin);
	});

	$effect(() => {
		if (!code.logo_url) {
			logoImage = null;
			logoData = null;
			return;
		}
		let cancelled = false;
		const source = code.logo_url;
		loadImage(source)
			.then((image) => {
				if (cancelled) return;
				logoImage = image;
				return fetch(source)
					.then((response) => response.blob())
					.then(
						(blob) =>
							new Promise<string>((resolve, reject) => {
								const reader = new FileReader();
								reader.onload = () => resolve(String(reader.result));
								reader.onerror = () => reject(reader.error);
								reader.readAsDataURL(blob);
							})
					);
			})
			.then((dataUrl) => {
				if (!cancelled && dataUrl) logoData = dataUrl;
			})
			.catch(() => {
				if (!cancelled) logoImage = null;
			});
		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		const target = canvas;
		const settings = options;
		if (!target) return;
		renderQr(target, qrTarget || `loading/${code.id}`, settings)
			.then(() => (message = ''))
			.catch((cause) => (message = String(cause)));
	});

	async function saveSvg() {
		try {
			const svg = await renderSvg(qrTarget, options, logoData);
			downloadSvg(svg, `qrcode-${code.id}.svg`);
		} catch (cause) {
			message = String(cause);
		}
	}

	async function copyLink() {
		await navigator.clipboard.writeText(qrTarget);
		message = isTracked ? 'Short link copied.' : 'Content copied.';
	}

	function confirmDelete(event: SubmitEvent) {
		if (!confirm('Delete this QR code and its scan log?')) event.preventDefault();
	}
</script>

<div class="masthead">
	<h1>{code.label}</h1>
	<p>QR code · {code.id} · created {new Date(code.created_at).toLocaleString()}</p>
</div>

<div class="grid">
	<section class="panel stage">
		<div class="stage-body">
			<div class="qr-frame"><canvas class="qr" bind:this={canvas}></canvas></div>
			<div class="actions">
				<button onclick={() => { if (canvas) downloadPng(canvas, `qrcode-${code.id}.png`); recordLocalDownload(); }}>Download PNG</button>
				<button class="secondary" onclick={() => { saveSvg(); recordLocalDownload(); }}>Download SVG</button>
				<button class="secondary" onclick={copyLink}>{isTracked ? 'Copy short link' : 'Copy content'}</button>
			</div>
			{#if message}
				<p class="hint">{message}</p>
			{/if}
		</div>
	</section>

	<section class="panel">
		<h2>Details</h2>
		<div class="stat-grid">
			{#if isTracked}
				<div class="card"><strong>{code.scans}</strong><span>Scans logged</span></div>
				<div class="card"><strong>{code.campaign_name ?? 'None'}</strong><span>Campaign</span></div>
			{:else}
				<div class="card"><strong>Direct</strong><span>No tracking link</span></div>
			{/if}
		</div>
		{#if isTracked}
			<div class="field">
				<label for="short-link">Short link</label>
				<input id="short-link" type="text" readonly value={shortUrl} />
				<p class="hint">Scanning logs the visit, then redirects to the link or shows the stored content.</p>
			</div>
		{/if}
		<div class="field">
			<label for="encoded-content">Encoded content</label>
			<textarea id="encoded-content" readonly rows="3">{code.content}</textarea>
		</div>
		<p class="hint">
			{code.type} · {code.modules} modules · {effectiveEc(options)} error correction · {code.logo} logo
		</p>
		{#if code.last_scan_at}
			<p class="hint">Last scan: {new Date(code.last_scan_at).toLocaleString()}</p>
		{/if}
		<form method="POST" action="?/delete" onsubmit={confirmDelete}>
			<button class="danger" type="submit">Delete QR code</button>
		</form>
	</section>
</div>
