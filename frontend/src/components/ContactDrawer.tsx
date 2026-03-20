import { useEffect, useState } from 'react';
import { getContact } from '../api';

interface Activity {
  id: string;
  type: string;
  timestamp: string;
  metadata: Record<string, any>;
}

interface ContactDetail {
  id: string;
  name: string;
  email: string;
  company: string;
  lifecycle_stage: string;
  source: string;
  deal_value: number;
  last_activity: string;
  activities: Activity[];
}

interface Props {
  contactId: string;
  onClose: () => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function formatMoney(n: number) {
  return '$' + n.toLocaleString();
}

export default function ContactDrawer({ contactId, onClose }: Props) {
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getContact(contactId)
      .then((res: any) => setContact(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [contactId]);

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="drawer">
        <div className="drawer-header">
          <h2>{contact?.name ?? 'Loading...'}</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="drawer-body">
          {loading && <div className="loading">Loading...</div>}

          {contact && (
            <>
              <div className="contact-info">
                <p><strong>Email:</strong> {contact.email}</p>
                <p><strong>Company:</strong> {contact.company}</p>
                <p><strong>Stage:</strong> {contact.lifecycle_stage}</p>
                <p><strong>Source:</strong> {contact.source}</p>
                <p><strong>Deal Value:</strong> {formatMoney(contact.deal_value)}</p>
                <p><strong>Last Activity:</strong> {formatDate(contact.last_activity)}</p>
              </div>

              <div className="activities-title">
                Activities ({contact.activities.length})
              </div>

              {contact.activities.length === 0 && (
                <p style={{ color: '#999', fontSize: '13px' }}>No activities yet.</p>
              )}

              {contact.activities.map(activity => (
                <div key={activity.id} className="activity-item">
                  <div className="activity-type">
                    {activity.type.replace(/_/g, ' ')}
                  </div>
                  <div className="activity-time">{formatDate(activity.timestamp)}</div>
                  {Object.keys(activity.metadata).length > 0 && (
                    <div className="activity-meta">
                      {Object.entries(activity.metadata).map(([k, v]) => (
                        <span key={k} style={{ marginRight: 10 }}>
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
