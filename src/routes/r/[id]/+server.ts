import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCampaign, getCode, logScan } from '../../../lib/server/db';

function escapeHtml(value: string): string {
	return value.replace(
		/[&<>"']/g,
		(char) =>
			({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!
	);
}

function handoff(code: { type: string; content: string; label: string }): string {
	let detail = '';
	if (code.type === 'email') {
		detail = `<p><a href="mailto:${escapeHtml(code.content.slice(7))}">Open email</a></p>`;
	} else if (code.type === 'phone') {
		detail = `<p><a href="tel:${escapeHtml(code.content.slice(4))}">Call number</a></p>`;
	} else if (code.type === 'wifi') {
		detail = `<pre>${escapeHtml(code.content)}</pre>`;
	} else {
		detail = `<p>${escapeHtml(code.content)}</p>`;
	}
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(code.label || 'QR code')}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;color:#16202c}h1{font-size:1.4rem}a{color:#1f5f7a}pre{white-space:pre-wrap;background:#f4f6f8;padding:1rem;border-radius:6px}</style>
</head><body><h1>${escapeHtml(code.label || 'QR code')}</h1><p>Scan recorded.</p>${detail}</body></html>`;
}

export const GET: RequestHandler = async ({ params, cookies }) => {
	const code = await getCode(params.id);
	if (!code) error(404, 'QR code not found');

	let visitor = cookies.get('qr_visitor');
	if (!visitor) {
		visitor = crypto.randomUUID();
		cookies.set('qr_visitor', visitor, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365 * 2
		});
	}
	await logScan(code.id, visitor);

	const campaign = code.campaign_id ? await getCampaign(code.campaign_id) : null;
	if (campaign) redirect(302, campaign.target_url, { external: true });
	if (code.type === 'url' && /^https?:\/\//i.test(code.content)) {
		redirect(302, code.content, { external: true });
	}

	return new Response(handoff(code), {
		headers: { 'content-type': 'text/html; charset=utf-8' }
	});
};
