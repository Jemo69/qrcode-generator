<script lang="ts">
	import type { PageProps } from './$types';
	import {
		canvasSize,
		directContent,
		downloadPng,
		downloadSvg,
		effectiveEc,
		loadImage,
		renderQr,
		renderSvg
	} from '../lib/qr';
	import { recordLocalDownload, recordLocalGeneration } from '../lib/localStats';
	import type { CodeType, EcLevel, LogoChoice } from '../lib/types';

	let { data, form }: PageProps = $props();

	let tracked = $state(true);

	let type = $state<CodeType>('url');
	let values = $state<Record<string, string>>({ url: '', text: '', email: '', phone: '' });
	let wifi = $state({ ssid: '', pass: '', enc: 'WPA', hidden: false });
	let fg = $state('#000000');
	let bg = $state('#ffffff');
	let modules = $state(29);
	let ec = $state<EcLevel>('M');
	let logo = $state<LogoChoice>('none');
	let customDataUrl = $state<string | null>(null);
	let logoImage = $state<HTMLImageElement | null>(null);
	let previewCanvas = $state<HTMLCanvasElement | null>(null);
	let previewError = $state('');

	const types: Array<{ value: CodeType; label: string }> = [
		{ value: 'url', label: 'URL' },
		{ value: 'text', label: 'Text' },
		{ value: 'wifi', label: 'WiFi' },
		{ value: 'email', label: 'Email' },
		{ value: 'phone', label: 'Phone' }
	];
	const levels: EcLevel[] = ['L', 'M', 'Q', 'H'];

	let payload = $derived(directContent(type, values, wifi));
	let options = $derived({ fg, bg, modules, ec, logo, logoImage });

	$effect(() => {
		const src =
			logo === 'church'
				? '/logos/church.svg'
				: logo === 'cashapp'
					? '/logos/cashapp.svg'
					: logo === 'custom'
						? customDataUrl
						: null;
		if (!src) {
			logoImage = null;
			return;
		}
		let cancelled = false;
		loadImage(src)
			.then((image) => {
				if (!cancelled) logoImage = image;
			})
			.catch(() => {
				if (!cancelled) logoImage = null;
			});
		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		const canvas = previewCanvas;
		const text = payload;
		const settings = options;
		if (!canvas) return;
		const timer = setTimeout(async () => {
			if (!text) {
				canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
				previewError = '';
				return;
			}
			try {
				await renderQr(canvas, text, settings);
				previewError = '';
			} catch (cause) {
				previewError = String(cause);
			}
		}, 250);
		return () => clearTimeout(timer);
	});

	function noteGeneration() {
		recordLocalGeneration(type, payload ?? '');
	}

	async function saveDirectSvg() {
		if (!payload) return;
		try {
			const svg = await renderSvg(payload, options, customDataUrl);
			downloadSvg(svg, 'qrcode.svg');
			recordLocalGeneration(type, payload);
			recordLocalDownload();
		} catch (cause) {
			previewError = String(cause);
		}
	}

	function saveDirectPng() {
		if (!previewCanvas || !payload) return;
		downloadPng(previewCanvas, 'qrcode.png');
		recordLocalGeneration(type, payload);
		recordLocalDownload();
	}

	async function chooseLogo(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) {
			customDataUrl = null;
			return;
		}
		customDataUrl = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result));
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});
		logo = 'custom';
	}
</script>

<div class="masthead">
	<h1>QR codes that carry your link and your logo.</h1>
	<p>Build a tracked QR code and watch it render live. Download it as PNG or SVG.</p>
</div>

<div class="grid">
	<section class="panel">
		<h2 class="sr-only">QR code settings</h2>
		<form method="POST" action="?/create" enctype="multipart/form-data" onsubmit={noteGeneration}>
			<input type="hidden" name="type" value={type} />
			<input type="hidden" name="content" value={payload ?? ''} />
			<input type="hidden" name="fg" value={fg} />
			<input type="hidden" name="bg" value={bg} />
			<input type="hidden" name="modules" value={modules} />
			<input type="hidden" name="ec" value={effectiveEc(options)} />
			<input type="hidden" name="tracked" value={tracked ? '1' : '0'} />

			{#if form && 'message' in form && form.message}
				<p class="error">{form.message}</p>
			{/if}

			<div class="control-section">
				<fieldset class="field">
					<legend>What are you encoding?</legend>
					<div class="segmented">
						{#each types as item}
							<label><input type="radio" name="type-choice" value={item.value} bind:group={type} /><span>{item.label}</span></label>
						{/each}
					</div>
				</fieldset>

				<div class="field">
					<label for="label">Label</label>
					<input id="label" name="label" type="text" placeholder="Sunday service" />
				</div>

				<fieldset class="field">
					<legend>Link mode</legend>
					<div class="segmented">
						<label><input type="radio" name="track-mode" value={true} bind:group={tracked} /><span>Tracked (/r/ link)</span></label>
						<label><input type="radio" name="track-mode" value={false} bind:group={tracked} /><span>Direct (no tracking)</span></label>
					</div>
					<p class="hint">
						{tracked
							? 'Creates a /r/ short link that logs scans before redirecting.'
							: 'Encodes your URL or content directly — no tracking redirect.'}
					</p>
				</fieldset>

				{#if tracked}
					<div class="field">
						<label for="campaignId">Campaign</label>
						<select id="campaignId" name="campaignId">
							<option value="">No campaign</option>
							{#each data.campaigns as campaign}
								<option value={campaign.id}>{campaign.name}</option>
							{/each}
						</select>
						<p class="hint">Campaign codes redirect to the campaign link. Other codes use their own link.</p>
					</div>
				{/if}
			</div>

			<div class="control-section">
				{#if type === 'wifi'}
					<div class="field">
						<label for="wifi-ssid">Network name (SSID)</label>
						<input id="wifi-ssid" type="text" bind:value={wifi.ssid} />
					</div>
					<div class="field">
						<label for="wifi-pass">Password</label>
						<input id="wifi-pass" type="text" bind:value={wifi.pass} />
					</div>
					<div class="field">
						<label for="wifi-enc">Security</label>
						<select id="wifi-enc" bind:value={wifi.enc}>
							<option value="WPA">WPA / WPA2</option>
							<option value="WEP">WEP</option>
							<option value="nopass">None (open)</option>
						</select>
					</div>
					<div class="field">
						<label for="wifi-hidden"><input id="wifi-hidden" type="checkbox" bind:checked={wifi.hidden} /> Hidden network</label>
					</div>
				{:else if type === 'text'}
					<div class="field">
						<label for="input-text">Text</label>
						<textarea id="input-text" rows="4" bind:value={values.text}></textarea>
					</div>
				{:else if type === 'email'}
					<div class="field">
						<label for="input-email">Email address</label>
						<input id="input-email" type="email" bind:value={values.email} />
					</div>
				{:else if type === 'phone'}
					<div class="field">
						<label for="input-phone">Phone number</label>
						<input id="input-phone" type="tel" bind:value={values.phone} />
					</div>
				{:else}
					<div class="field">
						<label for="input-url">Text or URL</label>
						<input id="input-url" type="text" placeholder="https://example.com" bind:value={values.url} />
					</div>
				{/if}
			</div>

			<div class="control-section">
				<div class="field-row">
					<div class="field">
						<label for="fg">Foreground <span class="hex">{fg}</span></label>
						<input id="fg" type="color" bind:value={fg} />
					</div>
					<div class="field">
						<label for="bg">Background <span class="hex">{bg}</span></label>
						<input id="bg" type="color" bind:value={bg} />
					</div>
				</div>

				<div class="field">
					<label for="size">Size: {modules} modules</label>
					<input id="size" type="range" min="21" max="177" bind:value={modules} />
				</div>

				<fieldset class="field">
					<legend>Error correction</legend>
					<div class="segmented">
						{#each levels as level}
							<label><input
								type="radio"
								name="ec-level"
								value={level}
								checked={level === effectiveEc(options)}
								disabled={logo !== 'none'}
								onchange={() => { if (logo === 'none') ec = level; }}
							/><span>{level}</span></label>
						{/each}
					</div>
					<p class="hint">Higher levels recover more damaged modules. L ~7%, M ~15%, Q ~25%, H ~30%.</p>
				</fieldset>
			</div>

			<div class="control-section">
				<div class="field">
					<label for="custom-logo">Church or brand logo</label>
					<input
						id="custom-logo"
						name="logoFile"
						type="file"
						accept="image/png,image/jpeg,image/webp"
						onchange={chooseLogo}
					/>
					{#if logo === 'custom'}
						<button class="secondary" type="button" onclick={() => { logo = 'none'; customDataUrl = null; const input = document.getElementById('custom-logo') as HTMLInputElement; if (input) input.value = ''; }}>Remove logo</button>
					{/if}
					<p class="hint">PNG, JPEG, or WebP up to 2 MB. The logo sits in the centre with white padding. Error correction switches to H while a logo is present.</p>
				</div>
			</div>

			<button type="submit" disabled={!payload}>{tracked ? 'Create tracked QR' : 'Save direct QR'}</button>
		</form>
	</section>

	<section class="panel stage" class:empty={!payload}>
		<h2 class="sr-only">Live preview</h2>
		<div class="stage-body">
			<div class="qr-frame" hidden={!payload}><canvas class="qr" bind:this={previewCanvas} width={canvasSize(29)} height={canvasSize(29)}></canvas></div>
			{#if payload}
				<div class="actions">
					<button type="button" onclick={saveDirectPng}>Download PNG</button>
					<button type="button" class="secondary" onclick={saveDirectSvg}>Download SVG</button>
				</div>
				<p class="hint">
					{tracked
						? 'Live preview of your content. Save to get a /r/ tracked link and scan log, or download directly.'
						: 'Direct QR preview — encodes your content directly with no tracking link.'}
				</p>
				<p class="hint">Error correction {effectiveEc(options)}{logo !== 'none' ? ', raised for the logo' : ''}</p>
			{:else}
				<p class="hint">Your QR code appears here as you type.</p>
			{/if}
			{#if previewError}
				<p class="error">{previewError}</p>
			{/if}
		</div>
	</section>
</div>
