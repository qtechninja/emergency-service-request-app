const express = require('express');
const router = express.Router();

// GET /api/requests
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const rows = db.prepare(`
      SELECT r.*,
             t.name AS techName, t.specialty AS techSpecialty,
             t.phone AS techPhone, t.avgRating AS techRating
      FROM requests r
      LEFT JOIN technicians t ON r.technicianId = t.id
      ORDER BY r.createdAt DESC
    `).all();
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests
router.post('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { category, description, userLat, userLng } = req.body;

    if (!category || !category.trim()) {
      return res.status(400).json({ error: 'Category is required' });
    }
    if (!description || description.trim().length < 10) {
      return res.status(400).json({ error: 'Description must be at least 10 characters' });
    }

    const specialtyMap = {
      Electrical: 'Electrician',
      Plumbing: 'Plumber',
      HVAC: 'HVAC Technician',
      Locksmith: 'Locksmith',
      'Appliance Repair': 'Appliance Repair',
    };

    let technicianId = null;
    const specialty = specialtyMap[category];
    if (specialty) {
      const tech = db.prepare(
        'SELECT id FROM technicians WHERE specialty = ? ORDER BY avgRating DESC LIMIT 1'
      ).get(specialty);
      if (tech) technicianId = tech.id;
    }
    if (!technicianId) {
      const fallback = db.prepare('SELECT id FROM technicians ORDER BY avgRating DESC LIMIT 1').get();
      if (fallback) technicianId = fallback.id;
    }

    const status = technicianId ? 'assigned' : 'pending';

    const result = db.prepare(`
      INSERT INTO requests (userId, category, description, status, technicianId, userLat, userLng)
      VALUES ('user-1', ?, ?, ?, ?, ?, ?)
    `).run(
      category.trim(),
      description.trim(),
      status,
      technicianId,
      userLat || 5.6037,
      userLng || -0.1870
    );

    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ data: request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/:id
router.get('/:id', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    const request = db.prepare(`
      SELECT r.*,
             t.name AS techName, t.specialty AS techSpecialty,
             t.phone AS techPhone, t.lat AS techLat, t.lng AS techLng,
             t.avgRating AS techRating
      FROM requests r
      LEFT JOIN technicians t ON r.technicianId = t.id
      WHERE r.id = ?
    `).get(id);

    if (!request) return res.status(404).json({ error: 'Request not found' });

    const photos = db.prepare('SELECT * FROM photos WHERE requestId = ? ORDER BY createdAt').all(id);
    const quote = db.prepare('SELECT * FROM quotes WHERE requestId = ? ORDER BY createdAt DESC LIMIT 1').get(id);
    const payment = db.prepare('SELECT * FROM payments WHERE requestId = ? ORDER BY createdAt DESC LIMIT 1').get(id);
    const rating = db.prepare('SELECT * FROM ratings WHERE requestId = ? ORDER BY createdAt DESC LIMIT 1').get(id);

    if (quote && quote.breakdown) {
      try { quote.breakdown = JSON.parse(quote.breakdown); } catch {}
    }

    res.json({ data: { ...request, photos, quote, payment, rating } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/photos
router.post('/:id/photos', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;
    const { photos } = req.body;

    const request = db.prepare('SELECT id FROM requests WHERE id = ?').get(id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (!Array.isArray(photos) || photos.length === 0) {
      return res.status(400).json({ error: 'No photos provided' });
    }

    const insert = db.prepare('INSERT INTO photos (requestId, type, url) VALUES (?, ?, ?)');
    const inserted = [];
    for (const photo of photos) {
      if (!photo.type || !photo.dataUrl) continue;
      const r = insert.run(id, photo.type, photo.dataUrl);
      inserted.push({ id: r.lastInsertRowid, requestId: Number(id), type: photo.type, url: photo.dataUrl });
    }

    res.status(201).json({ data: inserted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/quote
router.post('/:id/quote', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;
    const { amount, breakdown } = req.body;

    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (!request.technicianId) return res.status(400).json({ error: 'No technician assigned to this request' });
    if (!amount || Number(amount) <= 0) return res.status(400).json({ error: 'Valid amount is required' });
    if (!Array.isArray(breakdown) || breakdown.length === 0) {
      return res.status(400).json({ error: 'Quote breakdown is required' });
    }

    const result = db.prepare(`
      INSERT INTO quotes (requestId, technicianId, amount, breakdown)
      VALUES (?, ?, ?, ?)
    `).run(id, request.technicianId, Number(amount), JSON.stringify(breakdown));

    db.prepare("UPDATE requests SET status = 'quoted' WHERE id = ?").run(id);

    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(result.lastInsertRowid);
    quote.breakdown = JSON.parse(quote.breakdown);
    res.status(201).json({ data: quote });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/requests/:id/quote/accept
router.put('/:id/quote/accept', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;
    const { action } = req.body;

    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    const quote = db.prepare(
      'SELECT * FROM quotes WHERE requestId = ? ORDER BY createdAt DESC LIMIT 1'
    ).get(id);
    if (!quote) return res.status(404).json({ error: 'No quote found for this request' });

    if (action === 'decline') {
      db.prepare("UPDATE quotes SET status = 'declined' WHERE id = ?").run(quote.id);
      db.prepare("UPDATE requests SET status = 'declined' WHERE id = ?").run(id);
      return res.json({ data: { status: 'declined' } });
    }

    db.prepare("UPDATE quotes SET status = 'accepted' WHERE id = ?").run(quote.id);
    db.prepare("UPDATE requests SET status = 'accepted' WHERE id = ?").run(id);

    res.json({ data: { status: 'accepted', amount: quote.amount } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/payment
router.post('/:id/payment', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;
    const { provider, phoneNumber } = req.body;

    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    const quote = db.prepare(
      "SELECT * FROM quotes WHERE requestId = ? AND status = 'accepted' ORDER BY createdAt DESC LIMIT 1"
    ).get(id);
    if (!quote) return res.status(400).json({ error: 'No accepted quote found. Please accept a quote first.' });

    const validProviders = ['MTN', 'Telecel', 'Airtel Tigo'];
    if (!provider || !validProviders.includes(provider)) {
      return res.status(400).json({ error: 'Provider must be one of: MTN, Telecel, Airtel Tigo' });
    }
    if (!phoneNumber || phoneNumber.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ error: 'Valid 10-digit phone number required' });
    }

    const result = db.prepare(`
      INSERT INTO payments (requestId, amount, provider, phoneNumber, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(id, quote.amount, provider, phoneNumber);

    const paymentId = result.lastInsertRowid;

    setTimeout(() => {
      try {
        db.prepare("UPDATE payments SET status = 'completed' WHERE id = ?").run(paymentId);
        db.prepare("UPDATE requests SET status = 'completed' WHERE id = ?").run(id);
      } catch {}
    }, 4000);

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
    res.status(201).json({ data: payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/rating
router.post('/:id/rating', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;
    const { score, comment } = req.body;

    const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (!request.technicianId) return res.status(400).json({ error: 'No technician to rate' });

    const scoreNum = Number(score);
    if (!scoreNum || scoreNum < 1 || scoreNum > 5) {
      return res.status(400).json({ error: 'Score must be between 1 and 5' });
    }

    const existing = db.prepare('SELECT id FROM ratings WHERE requestId = ?').get(id);
    if (existing) return res.status(400).json({ error: 'You have already rated this request' });

    const result = db.prepare(`
      INSERT INTO ratings (requestId, technicianId, score, comment)
      VALUES (?, ?, ?, ?)
    `).run(id, request.technicianId, scoreNum, comment || null);

    const stats = db.prepare(
      'SELECT AVG(score) as avg, COUNT(*) as cnt FROM ratings WHERE technicianId = ?'
    ).get(request.technicianId);
    db.prepare(
      'UPDATE technicians SET avgRating = ?, totalRatings = ? WHERE id = ?'
    ).run(Math.round(stats.avg * 10) / 10, stats.cnt, request.technicianId);

    db.prepare("UPDATE requests SET status = 'rated' WHERE id = ?").run(id);

    const rating = db.prepare('SELECT * FROM ratings WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ data: rating });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
