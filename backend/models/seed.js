module.exports = function seedDatabase(db) {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM technicians').get();
  if (count.cnt > 0) return;

  const now = new Date();
  function ago(hours) {
    return new Date(now.getTime() - hours * 3600000).toISOString().replace('T', ' ').slice(0, 19);
  }

  const insertTech = db.prepare(
    'INSERT INTO technicians (name, specialty, phone, lat, lng, avgRating, totalRatings) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  insertTech.run('Kwame Mensah', 'Electrician', '+233 24 123 4567', 5.6200, -0.1800, 4.8, 23);
  insertTech.run('Abena Osei', 'Plumber', '+233 55 234 5678', 5.5850, -0.2050, 4.6, 18);
  insertTech.run('Kofi Asante', 'HVAC Technician', '+233 20 345 6789', 5.6100, -0.1600, 4.9, 31);
  insertTech.run('Ama Boateng', 'Locksmith', '+233 26 456 7890', 5.5750, -0.1950, 4.7, 15);
  insertTech.run('Yaw Darko', 'Appliance Repair', '+233 50 567 8901', 5.6350, -0.2050, 4.5, 12);

  const insertReq = db.prepare(
    'INSERT INTO requests (userId, category, description, status, technicianId, userLat, userLng, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertPhoto = db.prepare(
    'INSERT INTO photos (requestId, type, url, createdAt) VALUES (?, ?, ?, ?)'
  );
  const insertQuote = db.prepare(
    'INSERT INTO quotes (requestId, technicianId, amount, breakdown, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertPayment = db.prepare(
    'INSERT INTO payments (requestId, amount, provider, phoneNumber, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertRating = db.prepare(
    'INSERT INTO ratings (requestId, technicianId, score, comment, createdAt) VALUES (?, ?, ?, ?, ?)'
  );

  // Request 1: rated (2 days ago)
  const r1 = insertReq.run(
    'user-1', 'Electrical',
    'Power outage in my apartment — the main circuit breaker keeps tripping whenever I turn on the microwave and TV at the same time. Need urgent help.',
    'rated', 1, 5.6037, -0.1870, ago(48)
  );
  insertPhoto.run(r1.lastInsertRowid, 'issue', 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&auto=format', ago(48));
  insertPhoto.run(r1.lastInsertRowid, 'id_proof', 'https://placehold.co/400x250/e2e8f0/64748b?text=National+ID', ago(48));
  insertQuote.run(r1.lastInsertRowid, 1, 380, JSON.stringify([
    { item: 'Service call fee', amount: 80 },
    { item: 'Circuit breaker replacement', amount: 150 },
    { item: 'Labour (2 hours)', amount: 150 },
  ]), 'accepted', ago(47));
  insertPayment.run(r1.lastInsertRowid, 380, 'MTN', '0241234567', 'completed', ago(46));
  insertRating.run(r1.lastInsertRowid, 1, 5, 'Kwame was very professional and fixed the issue in under an hour. Excellent service!', ago(24));

  // Request 2: completed, payment done (yesterday)
  const r2 = insertReq.run(
    'user-1', 'Plumbing',
    'Burst pipe under the kitchen sink — water is flooding the cabinet below. Need emergency repair immediately before water spreads to other rooms.',
    'completed', 2, 5.6037, -0.1870, ago(26)
  );
  insertPhoto.run(r2.lastInsertRowid, 'issue', 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&auto=format', ago(26));
  insertPhoto.run(r2.lastInsertRowid, 'id_proof', 'https://placehold.co/400x250/e2e8f0/64748b?text=Ghana+Card', ago(26));
  insertQuote.run(r2.lastInsertRowid, 2, 320, JSON.stringify([
    { item: 'Emergency call-out fee', amount: 100 },
    { item: 'Pipe replacement & fittings', amount: 120 },
    { item: 'Labour', amount: 100 },
  ]), 'accepted', ago(25));
  insertPayment.run(r2.lastInsertRowid, 320, 'Telecel', '0553456789', 'completed', ago(24));

  // Request 3: in_progress (quote accepted, 5 hours ago)
  const r3 = insertReq.run(
    'user-1', 'HVAC',
    'AC unit stopped cooling completely. It turns on but blows warm air. Temperature in the house is 34°C and unbearable with young children.',
    'in_progress', 3, 5.6037, -0.1870, ago(5)
  );
  insertPhoto.run(r3.lastInsertRowid, 'issue', 'https://images.unsplash.com/photo-1631891437782-a1a03b4cc72f?w=400&auto=format', ago(5));
  insertQuote.run(r3.lastInsertRowid, 3, 550, JSON.stringify([
    { item: 'Diagnostic fee', amount: 50 },
    { item: 'Refrigerant recharge (R-410A)', amount: 250 },
    { item: 'AC filter & coil cleaning', amount: 100 },
    { item: 'Labour', amount: 150 },
  ]), 'accepted', ago(4));

  // Request 4: quoted (awaiting user response, 3 hours ago)
  const r4 = insertReq.run(
    'user-1', 'Locksmith',
    'Locked out of my home. Lost my keys and my spare key is with a family member who is currently out of the country. Need to get inside urgently.',
    'quoted', 4, 5.6037, -0.1870, ago(3)
  );
  insertPhoto.run(r4.lastInsertRowid, 'id_proof', 'https://placehold.co/400x250/e2e8f0/64748b?text=Passport', ago(3));
  insertQuote.run(r4.lastInsertRowid, 4, 200, JSON.stringify([
    { item: 'Emergency lockout fee', amount: 120 },
    { item: 'New key cutting (x2)', amount: 50 },
    { item: 'Labour', amount: 30 },
  ]), 'pending', ago(2));

  // Request 5: en_route (2 hours ago)
  const r5 = insertReq.run(
    'user-1', 'Electrical',
    'Sparking socket in the bedroom — one of the wall outlets started sparking and emitting burning smell when I plugged in my laptop charger. Very concerning.',
    'en_route', 1, 5.6037, -0.1870, ago(2)
  );
  insertPhoto.run(r5.lastInsertRowid, 'issue', 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&auto=format', ago(2));
  insertPhoto.run(r5.lastInsertRowid, 'id_proof', 'https://placehold.co/400x250/e2e8f0/64748b?text=Voter+ID', ago(2));

  // Request 6: assigned (1 hour ago)
  const r6 = insertReq.run(
    'user-1', 'Appliance Repair',
    'Washing machine making loud banging noise during spin cycle and stopped mid-wash with clothes still inside. Water not draining properly either.',
    'assigned', 5, 5.6037, -0.1870, ago(1)
  );

  // Request 7: pending (30 min ago)
  const r7 = insertReq.run(
    'user-1', 'Plumbing',
    'Toilet overflowing — water rising past the bowl rim. Tried plunging with no success. There may be a deep clog. Cannot use the bathroom at all.',
    'pending', null, 5.6037, -0.1870, ago(0.5)
  );
  insertPhoto.run(r7.lastInsertRowid, 'issue', 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&auto=format', ago(0.5));

  // Request 8: pending (just submitted)
  const r8 = insertReq.run(
    'user-1', 'Gas Leak',
    'Strong gas smell in the kitchen near the stove. All windows are open but smell persists. Pilot light on stove does not ignite. Potentially dangerous situation.',
    'pending', null, 5.6037, -0.1870, ago(0.15)
  );
};
