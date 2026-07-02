module.exports = function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS technicians (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL,
      phone TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      avgRating REAL DEFAULT 0,
      totalRatings INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL DEFAULT 'user-1',
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      technicianId INTEGER REFERENCES technicians(id),
      userLat REAL DEFAULT 5.6037,
      userLng REAL DEFAULT -0.1870,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requestId INTEGER NOT NULL REFERENCES requests(id),
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requestId INTEGER NOT NULL REFERENCES requests(id),
      technicianId INTEGER NOT NULL REFERENCES technicians(id),
      amount REAL NOT NULL,
      breakdown TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requestId INTEGER NOT NULL REFERENCES requests(id),
      amount REAL NOT NULL,
      provider TEXT NOT NULL,
      phoneNumber TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requestId INTEGER NOT NULL REFERENCES requests(id),
      technicianId INTEGER NOT NULL REFERENCES technicians(id),
      score INTEGER NOT NULL,
      comment TEXT,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);
};
