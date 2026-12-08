function isSafePath(value: string): boolean {
	if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
		return false;
	}
	if (/[\u0000-\u001f\u007f-\u009f]/.test(value)) {
		return false;
	}
	return !value.split(/[/?#]/).includes('..');
}

export function safeRedirect(value: string): string {
	if (!/^[\u0020-\u007e]*$/.test(value)) return '/';
	let current = value;
	for (let i = 0; i < 3; i++) {
		if (!isSafePath(current)) return '/';
		try {
			const decoded = decodeURIComponent(current);
			if (decoded === current) return value;
			current = decoded;
		} catch {
			return i === 0 ? '/' : value;
		}
	}
	return isSafePath(current) ? value : '/';
}
