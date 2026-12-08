const express = require('express');
const path = require('path');


const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS komplett offen
app.use(cors());
app.use(express.json());

// Sicherheit: .env und Server-Dateien nicht ausliefern
app.use((req, res, next) => {
  if (req.path.startsWith('/.') || req.path === '/server.js' || req.path === '/package.json') {
    return res.status(404).send('Not found');
  }
  next();
});

// Frontend (HTML/CSS/JS) ausliefern
app.use(express.static(__dirname));

// Supabase REST API
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

// Hilfsfunktion: Supabase-Antwort prüfen
async function checkSupabaseResponse(response) {
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`Supabase Fehler (${response.status}): ${text}`);
  }

  if (!text) {
    return [];
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`JSON Parse Fehler: ${text}`);
  }
}

// ============================================
// AUTHENTIFIZIERUNG
// ============================================

// POST /api/login
app.post('/api/login', async (req, res) => {
  const { kuerzel, passwort } = req.body;

  if (!kuerzel || !passwort) {
    return res.status(400).json({ error: 'Kürzel und Passwort sind erforderlich' });
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/benutzer?select=*&kuerzel=eq.${kuerzel}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);

    if (data.length === 0) {
      return res.status(401).json({ error: 'Benutzer nicht gefunden' });
    }

    const benutzer = data[0];
    const passwortMatch = await bcrypt.compare(passwort, benutzer.passwort);

    if (!passwortMatch) {
      return res.status(401).json({ error: 'Falsches Passwort' });
    }

    res.json({
      success: true,
      id: benutzer.id,
      vorname: benutzer.vorname,
      nachname: benutzer.nachname,
      kuerzel: benutzer.kuerzel,
      ist_admin: benutzer.ist_admin,
      muss_passwort_aendern: benutzer.muss_passwort_aendern
    });
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/passwort-aendern
app.post('/api/passwort-aendern', async (req, res) => {
  const { kuerzel, altes_passwort, neues_passwort } = req.body;

  if (!kuerzel || !altes_passwort || !neues_passwort) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich' });
  }

  if (neues_passwort.length < 6) {
    return res.status(400).json({ error: 'Passwort muss mindestens 6 Zeichen haben' });
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/benutzer?select=*&kuerzel=eq.${kuerzel}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);

    if (data.length === 0) {
      return res.status(401).json({ error: 'Benutzer nicht gefunden' });
    }

    const benutzer = data[0];
    const passwortMatch = await bcrypt.compare(altes_passwort, benutzer.passwort);

    if (!passwortMatch) {
      return res.status(401).json({ error: 'Altes Passwort ist falsch' });
    }

    const hashedPasswort = await bcrypt.hash(neues_passwort, 10);

    const updateResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/benutzer?kuerzel=eq.${kuerzel}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          passwort: hashedPasswort,
          muss_passwort_aendern: false
        })
      }
    );

    await checkSupabaseResponse(updateResponse);

    res.json({ success: true, message: 'Passwort erfolgreich geändert' });
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// BENUTZER-VERWALTUNG (nur Admin)
// ============================================

// GET /api/benutzer
app.get('/api/benutzer', async (req, res) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/benutzer?select=*`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/benutzer
app.post('/api/benutzer', async (req, res) => {
  const { vorname, nachname, initialpasswort } = req.body;

  if (!vorname || !nachname || !initialpasswort) {
    return res.status(400).json({ error: 'Vorname, Nachname und Initialpasswort sind erforderlich' });
  }

  if (initialpasswort.length < 6) {
    return res.status(400).json({ error: 'Initialpasswort muss mindestens 6 Zeichen haben' });
  }

  const kuerzel = (vorname.substring(0, 3) + nachname.substring(0, 3)).toLowerCase();

  try {
    const checkResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/benutzer?select=id&kuerzel=eq.${kuerzel}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const existing = await checkResponse.json();

    if (existing.length > 0) {
      return res.status(409).json({ error: `Kürzel "${kuerzel}" existiert bereits` });
    }

    const hashedPasswort = await bcrypt.hash(initialpasswort, 10);

    const response = await fetch(`${SUPABASE_URL}/rest/v1/benutzer`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        vorname,
        nachname,
        kuerzel,
        passwort: hashedPasswort,
        muss_passwort_aendern: true,
        ist_admin: false
      })
    });

    const data = await checkSupabaseResponse(response);

    res.status(201).json({
      ...data,
      kuerzel: kuerzel,
      vorname: vorname,
      nachname: nachname
    });
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// KATEGORIEN
// ============================================

// GET /api/kategorien
app.get('/api/kategorien', async (req, res) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/kategorien?select=*`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/kategorien
app.post('/api/kategorien', async (req, res) => {
  const { name, ueberkategorie_id } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name ist erforderlich' });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/kategorien`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, ueberkategorie_id: ueberkategorie_id || null })
    });

    const data = await checkSupabaseResponse(response);
    res.status(201).json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/kategorien/:id
app.delete('/api/kategorien/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/kategorien?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase Fehler (${response.status}): ${errorText}`);
    }

    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// LAGERORTE (Code-Format: K03-01-00)
// ============================================

// GET /api/lagerorte
app.get('/api/lagerorte', async (req, res) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/lagerorte?select=*&order=code.asc`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/lagerorte
app.post('/api/lagerorte', async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Lagerplatz-Code ist erforderlich' });
  }

  try {
    const checkResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/lagerorte?select=id&code=eq.${encodeURIComponent(code)}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const existing = await checkSupabaseResponse(checkResponse);

    if (existing.length > 0) {
      return res.status(200).json({ id: existing[0].id, code, message: 'Lagerplatz existiert bereits' });
    }

    const response = await fetch(`${SUPABASE_URL}/rest/v1/lagerorte`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code })
    });

    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/lagerorte/:id
app.delete('/api/lagerorte/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/lagerorte?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase Fehler (${response.status}): ${errorText}`);
    }

    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// BOXEN
// ============================================

// GET /api/boxen
app.get('/api/boxen', async (req, res) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/boxen?select=*,lagerorte(code)&order=code.asc`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/boxen
app.post('/api/boxen', async (req, res) => {
  const { code, lagerort_id, details } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Box-Code ist erforderlich' });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/boxen`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code, lagerort_id: lagerort_id || null, details })
    });

    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/boxen/:id – Box umlagern / bearbeiten
app.put('/api/boxen/:id', async (req, res) => {
  const { id } = req.params;
  const { code, lagerort_id, details } = req.body;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/boxen?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code, lagerort_id: lagerort_id || null, details })
    });

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/boxen/:id
app.delete('/api/boxen/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Artikel in der Box entkoppeln
    await fetch(`${SUPABASE_URL}/rest/v1/artikel?box_id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ box_id: null })
    });

    const response = await fetch(`${SUPABASE_URL}/rest/v1/boxen?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase Fehler (${response.status}): ${errorText}`);
    }

    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/boxen/:id/ausleihen
app.post('/api/boxen/:id/ausleihen', async (req, res) => {
  const { id } = req.params;
  const { benutzer_name } = req.body;

  if (!benutzer_name) {
    return res.status(400).json({ error: 'Benutzername ist erforderlich' });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/boxen?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ausgeliehen_von: benutzer_name, lagerort_id: null })
    });

    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/boxen/:id/zurueckgeben
app.post('/api/boxen/:id/zurueckgeben', async (req, res) => {
  const { id } = req.params;
  const { lagerort_id, benutzer_name, ist_admin } = req.body;

  if (!lagerort_id) {
    return res.status(400).json({ error: 'Lagerplatz ist erforderlich' });
  }

  try {
    const boxRes = await fetch(`${SUPABASE_URL}/rest/v1/boxen?select=*&id=eq.${id}`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    const boxData = await checkSupabaseResponse(boxRes);

    if (boxData.length === 0) {
      return res.status(404).json({ error: 'Box nicht gefunden' });
    }

    const box = boxData[0];

    if (box.ausgeliehen_von !== benutzer_name && !ist_admin) {
      return res.status(403).json({ error: 'Nur der Ausleiher oder Admin kann zurückgeben' });
    }

    const response = await fetch(`${SUPABASE_URL}/rest/v1/boxen?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ausgeliehen_von: null, lagerort_id })
    });

    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// ARTIKEL
// ============================================

// GET /api/artikel
app.get('/api/artikel', async (req, res) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(code),boxen(id,code,ausgeliehen_von,lagerorte(code))&order=name.asc`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/artikel
app.post('/api/artikel', async (req, res) => {
  const { name, menge, lagerort_id, eingelagert_von, keywords, kategorie, details, kategorie_id, box_id } = req.body;

  if (!name || !menge) {
    return res.status(400).json({ error: 'Name und Menge sind erforderlich' });
  }

  if (!lagerort_id && !box_id) {
    return res.status(400).json({ error: 'Lagerplatz oder Box ist erforderlich' });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name,
        menge,
        lagerort_id: box_id ? null : lagerort_id,
        eingelagert_von,
        keywords,
        kategorie: kategorie || 'gebrauch',
        details,
        kategorie_id,
        box_id: box_id || null
      })
    });

    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/artikel/:id
app.put('/api/artikel/:id', async (req, res) => {
  const { id } = req.params;
  const { name, menge, lagerort_id, keywords, kategorie, details, kategorie_id, box_id } = req.body;

  if (!name || !menge) {
    return res.status(400).json({ error: 'Name und Menge sind erforderlich' });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name,
        menge,
        lagerort_id: box_id ? null : lagerort_id,
        keywords,
        kategorie: kategorie || 'gebrauch',
        details,
        kategorie_id,
        box_id: box_id || null
      })
    });

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/artikel/:id
app.delete('/api/artikel/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase Fehler (${response.status}): ${errorText}`);
    }

    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artikel/search
app.get('/api/artikel/search', async (req, res) => {
  const query = (req.query.query || '').trim();
  const kategorie_id = req.query.kategorie_id || '';

  if (!query && !kategorie_id) {
    return res.json([]);
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(code),boxen(id,code,ausgeliehen_von,lagerorte(code)),kategorien(id,name,ueberkategorie_id)&order=name.asc`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const alleArtikel = await checkSupabaseResponse(response);

    // Kategorie-IDs ermitteln (Überkategorie → inkl. Unterkategorien)
    let erlaubteKategorieIds = null;

    if (kategorie_id) {
      const katResponse = await fetch(`${SUPABASE_URL}/rest/v1/kategorien?select=*`, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      });

      const kategorien = await checkSupabaseResponse(katResponse);
      const kat = kategorien.find(k => String(k.id) === String(kategorie_id));

      if (kat && !kat.ueberkategorie_id) {
        erlaubteKategorieIds = [
          kat.id,
          ...kategorien.filter(k => k.ueberkategorie_id === kat.id).map(k => k.id)
        ];
      } else {
        erlaubteKategorieIds = [Number(kategorie_id)];
      }
    }

    const queryLower = query.toLowerCase();

    let ergebnisse = alleArtikel.filter(item => {
      if (erlaubteKategorieIds) {
        if (!item.kategorie_id || !erlaubteKategorieIds.includes(item.kategorie_id)) {
          return false;
        }
      }

      if (query) {
        const name = (item.name || '').toLowerCase();
        const keywords = (item.keywords || '').toLowerCase();
        const kategorieName = item.kategorien ? (item.kategorien.name || '').toLowerCase() : '';

        if (!name.includes(queryLower) &&
            !keywords.includes(queryLower) &&
            !kategorieName.includes(queryLower)) {
          return false;
        }
      }

      return true;
    });

    // Namensverwandte zuerst, dann alphabetisch
    ergebnisse.sort((a, b) => {
      const aName = (a.name || '').toLowerCase();
      const bName = (b.name || '').toLowerCase();
      const aMatch = query && aName.includes(queryLower) ? 0 : 1;
      const bMatch = query && bName.includes(queryLower) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return aName.localeCompare(bName);
    });

    res.json(ergebnisse);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// AUSLEIH-SYSTEM (Artikel)
// ============================================

// POST /api/ausleihen
app.post('/api/ausleihen', async (req, res) => {
  const { artikel_id, benutzer_name, menge, lagerort_id } = req.body;

  if (!artikel_id || !benutzer_name || !menge) {
    return res.status(400).json({ error: 'Artikel, Benutzer und Menge sind erforderlich' });
  }

  try {
    const artikelResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*&id=eq.${artikel_id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const artikelData = await checkSupabaseResponse(artikelResponse);

    if (artikelData.length === 0) {
      return res.status(404).json({ error: 'Artikel nicht gefunden' });
    }

    const artikel = artikelData[0];

    if (menge > artikel.menge) {
      return res.status(400).json({ error: `Nur ${artikel.menge} Stück verfügbar` });
    }

    const ausleiheResponse = await fetch(`${SUPABASE_URL}/rest/v1/ausleihen`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        artikel_id,
        benutzer_name,
        menge,
        lagerort_id: lagerort_id || artikel.lagerort_id
      })
    });

    await checkSupabaseResponse(ausleiheResponse);

    const neueMenge = artikel.menge - menge;
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${artikel_id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        menge: neueMenge,
        lagerort_id: neueMenge === 0 ? null : artikel.lagerort_id
      })
    });

    await checkSupabaseResponse(updateResponse);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ausleihen/:id/zurueckgeben
app.post('/api/ausleihen/:id/zurueckgeben', async (req, res) => {
  const { id } = req.params;
  const { benutzer_name, lagerort_id, ist_admin } = req.body;

  if (!benutzer_name || !lagerort_id) {
    return res.status(400).json({ error: 'Benutzer und Lagerort sind erforderlich' });
  }

  try {
    const ausleiheResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/ausleihen?select=*&id=eq.${id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const ausleiheData = await checkSupabaseResponse(ausleiheResponse);

    if (ausleiheData.length === 0) {
      return res.status(404).json({ error: 'Ausleihe nicht gefunden' });
    }

    const ausleihe = ausleiheData[0];

    if (ausleihe.benutzer_name !== benutzer_name && !ist_admin) {
      return res.status(403).json({ error: 'Nur der Ausleiher oder Admin kann zurückgeben' });
    }

    const artikelResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*&id=eq.${ausleihe.artikel_id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const artikelData = await checkSupabaseResponse(artikelResponse);

    if (artikelData.length === 0) {
      return res.status(404).json({ error: 'Artikel nicht gefunden' });
    }

    const artikel = artikelData[0];
    const neueMenge = artikel.menge + ausleihe.menge;

    const updateArtikelResponse = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${ausleihe.artikel_id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        menge: neueMenge,
        lagerort_id: lagerort_id
      })
    });

    await checkSupabaseResponse(updateArtikelResponse);

    const updateAusleiheResponse = await fetch(`${SUPABASE_URL}/rest/v1/ausleihen?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        zurueckgegeben: true,
        lagerort_id: lagerort_id
      })
    });

    await checkSupabaseResponse(updateAusleiheResponse);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ausleihen/aktiv
app.get('/api/ausleihen/aktiv', async (req, res) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/ausleihen?select=*,artikel(name),lagerorte(code)&zurueckgegeben=eq.false`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ausleihen/benutzer?name=Max Mustermann
app.get('/api/ausleihen/benutzer', async (req, res) => {
  const name = req.query.name || '';

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/ausleihen?select=*,artikel(name),lagerorte(code)&benutzer_name=eq.${encodeURIComponent(name)}&zurueckgegeben=eq.false`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// LAGERPLATZ-SUCHE (nach Code)
// ============================================

// GET /api/lagerplatz/suche?code=K03-01-00
app.get('/api/lagerplatz/suche', async (req, res) => {
  const code = req.query.code || '';

  if (!code) {
    return res.status(400).json({ error: 'Lagerplatz-Code ist erforderlich' });
  }

  try {
    const loRes = await fetch(
      `${SUPABASE_URL}/rest/v1/lagerorte?select=id&code=eq.${encodeURIComponent(code)}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const loData = await checkSupabaseResponse(loRes);

    if (loData.length === 0) {
      return res.json([]);
    }

    const lagerort_id = loData[0].id;

    // Artikel direkt am Lagerort
    const aRes = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(code),boxen(id,code,ausgeliehen_von,lagerorte(code))&lagerort_id=eq.${lagerort_id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const direkt = await checkSupabaseResponse(aRes);

    // Boxen am Lagerort → deren Artikel
    const bRes = await fetch(
      `${SUPABASE_URL}/rest/v1/boxen?select=id&lagerort_id=eq.${lagerort_id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    const boxen = await checkSupabaseResponse(bRes);

    let inBoxen = [];
    if (boxen.length > 0) {
      const ids = boxen.map(b => b.id).join(',');
      const abRes = await fetch(
        `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(code),boxen(id,code,ausgeliehen_von,lagerorte(code))&box_id=in.(${ids})`,
        {
          headers: {
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`
          }
        }
      );
      inBoxen = await checkSupabaseResponse(abRes);
    }

    res.json([...direkt, ...inBoxen]);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// SERVER START
// ============================================
app.listen(PORT, () => {
  console.log(`API läuft auf http://localhost:${PORT}`);
});