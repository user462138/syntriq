import { useState, useEffect } from 'react';
import { getContacts, getFunnel, triggerSync, getSyncStatus } from './api';
import FunnelChart from './components/FunnelChart';
import ContactDrawer from './components/ContactDrawer';
import './index.css';

const STAGES = ['lead', 'mql', 'sql', 'opportunity', 'customer'];
const SOURCES = ['organic', 'paid', 'referral', 'direct'];

function formatMoney(n: number) {
  return '$' + n.toLocaleString();
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function App() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total_count: 0 });
  const [funnel, setFunnel] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStage, setFilterStage] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [syncRun, setSyncRun] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  function loadContacts(p = page) {
    setLoading(true);
    const params: Record<string, string> = { page: String(p), page_size: '15' };
    if (filterStage) params.lifecycle_stage = filterStage;
    if (filterSource) params.source = filterSource;

    getContacts(params)
      .then((res: any) => {
        setContacts(res.data);
        setPagination(res.pagination);
      })
      .catch(() => setError('Failed to load contacts'))
      .finally(() => setLoading(false));
  }

  function loadFunnel() {
    getFunnel()
      .then((res: any) => setFunnel(res.data))
      .catch(console.error);
  }

  useEffect(() => {
    loadContacts(1);
    setPage(1);
  }, [filterStage, filterSource]);

  useEffect(() => {
    loadContacts(page);
  }, [page]);

  useEffect(() => {
    loadFunnel();
    getSyncStatus().then((res: any) => setSyncRun(res.data)).catch(() => {});
  }, []);

  // poll while syncing
  useEffect(() => {
    if (!syncing) return;
    const interval = setInterval(() => {
      getSyncStatus().then((res: any) => {
        setSyncRun(res.data);
        if (res.data?.status !== 'running') {
          setSyncing(false);
          loadContacts(1);
          loadFunnel();
          setPage(1);
        }
      });
    }, 1500);
    return () => clearInterval(interval);
  }, [syncing]);

  function handleSync() {
    setSyncing(true);
    setError('');
    triggerSync()
      .then((res: any) => setSyncRun(res.data))
      .catch((err: any) => {
        setError(err.message);
        setSyncing(false);
      });
  }

  function getSyncStatusText() {
    if (!syncRun) return '';
    if (syncRun.status === 'running') return `Syncing...`;
    if (syncRun.status === 'completed') {
      return `Last sync: ${syncRun.contacts_synced} new, ${syncRun.contacts_updated} updated`;
    }
    if (syncRun.status === 'failed') return `Sync failed: ${syncRun.error_message}`;
    return '';
  }

  return (
    <div>
      {/* Navbar */}
      <div className="navbar">
        <h1>Syntriq — Contact Dashboard</h1>
        <div style={{ textAlign: 'right' }}>
          <button className="sync-btn" onClick={handleSync} disabled={syncing}>
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          {syncRun && <div className="sync-status">{getSyncStatusText()}</div>}
        </div>
      </div>

      {error && <div style={{ padding: '10px 24px' }}><div className="error-msg">{error}</div></div>}

      <div className="layout">
        {/* Sidebar */}
        <div className="sidebar">
          <h3>Pipeline Funnel</h3>
          <FunnelChart rows={funnel} />

          <h3>Filters</h3>
          <div className="filter-group">
            <label>Lifecycle Stage</label>
            <select value={filterStage} onChange={e => setFilterStage(e.target.value)}>
              <option value="">All stages</option>
              {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Source</label>
            <select value={filterSource} onChange={e => setFilterSource(e.target.value)}>
              <option value="">All sources</option>
              {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {(filterStage || filterSource) && (
            <button className="clear-btn" onClick={() => { setFilterStage(''); setFilterSource(''); }}>
              Clear filters
            </button>
          )}

          <h3 style={{ marginTop: '24px' }}>Summary</h3>
          <p style={{ fontSize: '13px', color: '#555' }}>
            Total contacts: <strong>{pagination.total_count}</strong>
          </p>
        </div>

        {/* Main content */}
        <div className="main">
          <div className="contacts-header">
            <h2>Contacts</h2>
            <span style={{ fontSize: '13px', color: '#888' }}>
              {pagination.total_count} total
            </span>
          </div>

          {loading && <div className="loading">Loading contacts...</div>}

          {!loading && (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Stage</th>
                  <th>Source</th>
                  <th>Deal Value</th>
                  <th>Last Activity</th>
                </tr>
              </thead>
              <tbody>
                {contacts.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: '#999', padding: '30px' }}>
                      No contacts found. Try syncing first.
                    </td>
                  </tr>
                )}
                {contacts.map(contact => (
                  <tr key={contact.id} onClick={() => setSelectedId(contact.id)}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{contact.name}</div>
                      <div style={{ fontSize: '12px', color: '#999' }}>{contact.email}</div>
                    </td>
                    <td>{contact.company}</td>
                    <td>
                      <span className={`badge badge-${contact.lifecycle_stage}`}>
                        {contact.lifecycle_stage}
                      </span>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{contact.source}</td>
                    <td>{formatMoney(contact.deal_value)}</td>
                    <td>{formatDate(contact.last_activity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              ← Prev
            </button>
            <span>Page {page} of {pagination.total_pages}</span>
            <button
              disabled={page >= pagination.total_pages}
              onClick={() => setPage(p => p + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Contact detail drawer */}
      {selectedId && (
        <ContactDrawer
          contactId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
