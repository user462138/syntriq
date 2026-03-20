import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pool from './db';
import { runSync } from './sync';
import './mockCrm';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// GET /contacts
app.get('/contacts', async (req, res) => {
  try {
    const { lifecycle_stage, source, page = '1', page_size = '15' } = req.query;

    const conditions: string[] = [];
    const params: any[] = [];

    if (lifecycle_stage) {
      params.push(lifecycle_stage);
      conditions.push(`lifecycle_stage = $${params.length}`);
    }
    if (source) {
      params.push(source);
      conditions.push(`source = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = parseInt(page as string);
    const pageSize = parseInt(page_size as string);
    const offset = (pageNum - 1) * pageSize;

    params.push(pageSize);
    params.push(offset);

    const contacts = await pool.query(
      `SELECT * FROM contacts ${where} ORDER BY last_activity DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const countParams = params.slice(0, params.length - 2);
    const count = await pool.query(
      `SELECT COUNT(*) FROM contacts ${where}`,
      countParams
    );

    const totalCount = parseInt(count.rows[0].count);

    res.json({
      data: contacts.rows,
      pagination: {
        page: pageNum,
        page_size: pageSize,
        total_count: totalCount,
        total_pages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contacts/funnel
app.get('/contacts/funnel', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT lifecycle_stage, COUNT(*) as count, SUM(deal_value) as total_deal_value
       FROM contacts GROUP BY lifecycle_stage`
    );
    res.json({ data: result.rows });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contacts/:id
app.get('/contacts/:id', async (req, res) => {
  try {
    const contact = await pool.query(
      'SELECT * FROM contacts WHERE id = $1',
      [req.params.id]
    );

    if (contact.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const activities = await pool.query(
      'SELECT * FROM activities WHERE contact_id = $1 ORDER BY timestamp DESC',
      [req.params.id]
    );

    res.json({ data: { ...contact.rows[0], activities: activities.rows } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /sync
app.post('/sync', async (req, res) => {
  try {
    // run sync in background
    runSync().catch(err => console.error('Sync failed:', err));

    // wait a bit then return the latest run
    await new Promise(r => setTimeout(r, 200));
    const latest = await pool.query(
      'SELECT * FROM sync_runs ORDER BY started_at DESC LIMIT 1'
    );

    res.status(202).json({ message: 'Sync started', data: latest.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /sync/status
app.get('/sync/status', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sync_runs ORDER BY started_at DESC LIMIT 1'
    );
    res.json({ data: result.rows[0] || null });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
