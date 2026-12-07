const KEY = 'qrcode-generator:stats:v1';

export interface LocalStats {
	generated: number;
	downloads: number;
	byType: Record<string, number>;
	history: Array<{ time: number; type: string; preview: string }>;
}

function empty(): LocalStats {
	return { generated: 0, downloads: 0, byType: {}, history: [] };
}

export function loadLocalStats(): LocalStats {
	if (typeof localStorage === 'undefined') return empty();
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		if (!saved) return empty();
		return {
			generated: Number(saved.generated) || 0,
			downloads: Number(saved.downloads) || 0,
			byType: saved.byType && typeof saved.byType === 'object' ? saved.byType : {},
			history: Array.isArray(saved.history) ? saved.history.slice(0, 25) : []
		};
	} catch {
		return empty();
	}
}

function save(stats: LocalStats): void {
	localStorage.setItem(KEY, JSON.stringify(stats));
}

export function recordLocalGeneration(type: string, preview: string): void {
	const stats = loadLocalStats();
	stats.generated += 1;
	stats.byType[type] = (stats.byType[type] ?? 0) + 1;
	stats.history.unshift({ time: Date.now(), type, preview: preview.slice(0, 80) });
	stats.history = stats.history.slice(0, 25);
	save(stats);
}

export function recordLocalDownload(): void {
	const stats = loadLocalStats();
	stats.downloads += 1;
	save(stats);
}

export function clearLocalStats(): void {
	localStorage.removeItem(KEY);
}
