import pool from './db';

const CRM_URL = process.env.CRM_API_URL || 'http://localhost:3001';

async function fetchPage(page: number) {
  const res = await fetch(`${CRM_URL}/api/contacts?page=${page}`);
  if (!res.ok) throw new Error(`Failed to fetch page ${page}`);
  return res.json() as any;
}

async function fetchActivities(contactId: string) {
  const res = await fetch(`${CRM_URL}/api/contacts/${contactId}/activities`);
  if (!res.ok) return { activities: [] };
  return res.json() as any;
}

export async function runSync() {
  // create a sync run record
  const runResult = await pool.query(
    `INSERT INTO sync_runs (status) VALUES ('running') RETURNING id`
  );
  const runId = runResult.rows[0].id;

  let contactsSynced = 0;
  let contactsUpdated = 0;

  try {
    // fetch first page to get total pages
    const firstPage = await fetchPage(1);
    const totalPages = firstPage.pagination.total_pages;

    // loop through all pages
    for (let page = 1; page <= totalPages; page++) {
      const data = page === 1 ? firstPage : await fetchPage(page);

      for (const contact of data.contacts) {
        // upsert contact
        const existing = await pool.query(
          'SELECT id FROM contacts WHERE id = $1',
          [contact.id]
        );

        if (existing.rows.length > 0) {
          await pool.query(
            `UPDATE contacts SET name=$1, email=$2, company=$3, lifecycle_stage=$4,
             last_activity=$5, deal_value=$6, source=$7, updated_at=NOW()
             WHERE id=$8`,
            [contact.name, contact.email, contact.company, contact.lifecycle_stage,
             contact.last_activity, contact.deal_value, contact.source, contact.id]
          );
          contactsUpdated++;
        } else {
          await pool.query(
            `INSERT INTO contacts (id, name, email, company, lifecycle_stage, last_activity, deal_value, source)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [contact.id, contact.name, contact.email, contact.company,
             contact.lifecycle_stage, contact.last_activity, contact.deal_value, contact.source]
          );
          contactsSynced++;
        }

        // fetch and save activities
        try {
          const { activities } = await fetchActivities(contact.id);
          for (const activity of activities) {
            await pool.query(
              `INSERT INTO activities (id, contact_id, type, timestamp, metadata)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (id) DO NOTHING`,
              [activity.id, contact.id, activity.type, activity.timestamp,
               JSON.stringify(activity.metadata)]
            );
          }
        } catch (err) {
          console.error(`Failed to sync activities for ${contact.id}`, err);
        }
      }
    }

    // mark sync as complete
    await pool.query(
      `UPDATE sync_runs SET status='completed', completed_at=NOW(),
       contacts_synced=$1, contacts_updated=$2 WHERE id=$3`,
      [contactsSynced, contactsUpdated, runId]
    );

    return { success: true, contactsSynced, contactsUpdated, runId };

  } catch (err: any) {
    await pool.query(
      `UPDATE sync_runs SET status='failed', completed_at=NOW(), error_message=$1 WHERE id=$2`,
      [err.message, runId]
    );
    throw err;
  }
}
