<script lang="ts">
	import type { PageProps } from './$types';
	import { canvasSize, directContent, effectiveEc, loadImage, renderQr } from '../lib/qr';
	import { recordLocalGeneration } from '../lib/localStats';
	import type { CodeType, EcLevel, LogoChoice } from '../lib/types';

	let { data, form }: PageProps = $props();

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
		{ value: 'text', label: 'Plain text' },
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

<h1>Generate a QR code</h1>
<p class="hint">
	Preview updates as you type. Create the code to get its ID, scan log, and short link.
</p>

<div class="grid">
	<section class="panel">
		<form method="POST" action="?/create" enctype="multipart/form-data" onsubmit={noteGeneration}>
			<input type="hidden" name="type" value={type} />
			<input type="hidden" name="content" value={payload ?? ''} />
			<input type="hidden" name="fg" value={fg} />
			<input type="hidden" name="bg" value={bg} />
			<input type="hidden" name="modules" value={modules} />
			<input type="hidden" name="ec" value={ec} />

			{#if form && 'message' in form && form.message}
				<p class="error">{form.message}</p>
			{/if}

			<div class="field">
				<label for="type">Type</label>
				<select id="type" bind:value={type}>
					{#each types as item}
						<option value={item.value}>{item.label}</option>
					{/each}
				</select>
			</div>

			<div class="field">
				<label for="label">Label</label>
				<input id="label" name="label" type="text" placeholder="Sunday service" />
			</div>

			<div class="field">
				<label for="campaignId">Campaign</label>
				<select id="campaignId" name="campaignId">
					<option value="">No campaign</option>
					{#each data.campaigns as campaign}
						<option value={campaign.id}>{campaign.name}</option>
					{/each}
				</select>
				<p class="hint">A campaign code redirects to the campaign link when scanned.</p>
			</div>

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

			<div class="field-row">
				<div class="field">
					<label for="fg">Foreground</label>
					<input id="fg" type="color" bind:value={fg} />
				</div>
				<div class="field">
					<label for="bg">Background</label>
					<input id="bg" type="color" bind:value={bg} />
				</div>
			</div>

			<div class="field">
				<label for="size">Size: {modules} modules</label>
				<input id="size" type="range" min="21" max="177" bind:value={modules} />
			</div>

			<fieldset class="field ec-opts">
				<legend>Error correction</legend>
				{#each levels as level}
					<label><input type="radio" name="ec-level" value={level} bind:group={ec} disabled={logo !== 'none'} /> {level}</label>
				{/each}
			</fieldset>

			<div class="field">
				<label for="custom-logo">Or upload a logo</label>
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
				<p class="hint">
					PNG, JPEG, or WebP up to 2 MB. A logo switches the QR to high error correction so it stays scannable.
					No logo artwork is bundled; upload whatever you want imprinted.
				</p>
			</div>

			<button type="submit" disabled={!payload}>Create tracked QR</button>
		</form>
	</section>

	<section class="panel">
		<h2>Live preview</h2>
		{#if payload}
			<div class="qr-frame"><canvas class="qr" bind:this={previewCanvas} width={canvasSize(29)} height={canvasSize(29)}></canvas></div>
			<p class="hint">Error correction {effectiveEc(options)}{logo !== 'none' ? ' (raised for logo)' : ''}</p>
		{:else}
			<p class="hint">Enter content to see the QR.</p>
		{/if}
		{#if previewError}
			<p class="error">{previewError}</p>
		{/if}
	</section>
</div>
