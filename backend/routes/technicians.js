const express = require('express');
const router = express.Router();

const USER_LAT = 5.6037;
const USER_LNG = -0.1870;
const STEP = 0.1; // move 10% closer each poll → arrives in ~35 polls (~3 min at 5s interval)

// GET /api/technicians/:id/location
router.get('/:id/location', (req, res) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    const tech = db.prepare('SELECT * FROM technicians WHERE id = ?').get(id);
    if (!tech) return res.status(404).json({ error: 'Technician not found' });

    const distLat = USER_LAT - tech.lat;
    const distLng = USER_LNG - tech.lng;
    const distance = Math.sqrt(distLat * distLat + distLng * distLng);

    let newLat = tech.lat;
    let newLng = tech.lng;

    if (distance > 0.001) {
      newLat = tech.lat + distLat * STEP;
      newLng = tech.lng + distLng * STEP;
      db.prepare('UPDATE technicians SET lat = ?, lng = ? WHERE id = ?').run(newLat, newLng, id);
    }

    const distanceMeters = Math.round(distance * 111000);
    const etaMinutes = Math.max(1, Math.round(distanceMeters / 500)); // assume ~30km/h in city

    res.json({
      data: {
        technicianId: tech.id,
        name: tech.name,
        specialty: tech.specialty,
        phone: tech.phone,
        lat: newLat,
        lng: newLng,
        userLat: USER_LAT,
        userLng: USER_LNG,
        distanceMeters,
        etaMinutes,
        arrived: distance <= 0.001,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
