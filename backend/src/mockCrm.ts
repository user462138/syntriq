import express from 'express';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3001;

const seedData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../seed-data.json'), 'utf-8')
);

// GET /api/contacts?page=1
app.get('/api/contacts', (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const pageData = seedData.paginated_contacts.find((p: any) => p.page === page);

  if (!pageData) {
    return res.status(404).json({ error: 'page not found' });
  }

  res.json({
    contacts: pageData.contacts,
    pagination: pageData.pagination,
  });
});

// GET /api/contacts/:id/activities
app.get('/api/contacts/:id/activities', (req, res) => {
  const contact = seedData.contacts_with_activities.find(
    (c: any) => c.contact.id === req.params.id
  );

  if (!contact) {
    return res.json({ activities: [] });
  }

  res.json({ activities: contact.activities });
});

app.listen(PORT, () => {
  console.log(`Mock CRM running on http://localhost:${PORT}`);
});
