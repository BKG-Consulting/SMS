// src/lib/getBranding.ts

export async function getBranding() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/branding`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return { name: 'Dual Dimension Consulting', logoUrl: '/default-logo.png' };
    }
    return res.json();
  } catch {
    return { name: 'Dual Dimension Consulting', logoUrl: '/default-logo.png' };
  }
} 