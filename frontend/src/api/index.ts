const BASE = '';

export async function getContacts(params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/contacts?${qs}`);
  if (!res.ok) throw new Error('Failed to fetch contacts');
  return res.json();
}

export async function getContact(id: string) {
  const res = await fetch(`${BASE}/contacts/${id}`);
  if (!res.ok) throw new Error('Failed to fetch contact');
  return res.json();
}

export async function getFunnel() {
  const res = await fetch(`${BASE}/contacts/funnel`);
  if (!res.ok) throw new Error('Failed to fetch funnel');
  return res.json();
}

export async function triggerSync() {
  const res = await fetch(`${BASE}/sync`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to start sync');
  return res.json();
}

export async function getSyncStatus() {
  const res = await fetch(`${BASE}/sync/status`);
  if (!res.ok) throw new Error('Failed to get sync status');
  return res.json();
}
