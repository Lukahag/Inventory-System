const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS komplett offen
app.use(cors());
app.use(express.json());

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

// POST /api/login – Login prüfen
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
    
    // Passwort prüfen (bcrypt)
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

// POST /api/passwort-aendern – Passwort ändern
app.post('/api/passwort-aendern', async (req, res) => {
  const { kuerzel, altes_passwort, neues_passwort } = req.body;
  
  if (!kuerzel || !altes_passwort || !neues_passwort) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich' });
  }
  
  if (neues_passwort.length < 6) {
    return res.status(400).json({ error: 'Passwort muss mindestens 6 Zeichen haben' });
  }
  
  try {
    // Benutzer laden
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
    
    // Altes Passwort prüfen (bcrypt)
    const passwortMatch = await bcrypt.compare(altes_passwort, benutzer.passwort);
    
    if (!passwortMatch) {
      return res.status(401).json({ error: 'Altes Passwort ist falsch' });
    }
    
    // Neues Passwort verschlüsseln
    const hashedPasswort = await bcrypt.hash(neues_passwort, 10);
    
    // Passwort aktualisieren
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
    
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// BENUTZER-VERWALTUNG (nur Admin)
// ============================================

// GET /api/benutzer – Alle Benutzer anzeigen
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

// POST /api/benutzer – Neuen Benutzer erstellen
app.post('/api/benutzer', async (req, res) => {
  const { vorname, nachname, initialpasswort } = req.body;
  
  if (!vorname || !nachname || !initialpasswort) {
    return res.status(400).json({ error: 'Vorname, Nachname und Initialpasswort sind erforderlich' });
  }
  
  if (initialpasswort.length < 6) {
    return res.status(400).json({ error: 'Initialpasswort muss mindestens 6 Zeichen haben' });
  }
  
  // Kürzel generieren: erste 3 Buchstaben vom Vornamen + erste 3 vom Nachnamen
  const kuerzel = (vorname.substring(0, 3) + nachname.substring(0, 3)).toLowerCase();
  
  try {
    // Prüfen, ob Kürzel bereits existiert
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
    
    // Passwort verschlüsseln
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
    
    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// LAGERORTE
// ============================================

// GET /api/lagerorte
app.get('/api/lagerorte', async (req, res) => {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/lagerorte?select=*`, {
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
  const { raum, schrank, fach } = req.body;
  if (!raum || !schrank || !fach) {
    return res.status(400).json({ error: 'Raum, Schrank und Fach sind erforderlich' });
  }
  try {
    // Prüfe zuerst, ob der Lagerort existiert
    const checkResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/lagerorte?select=id&raum=eq.${raum}&schrank=eq.${schrank}&fach=eq.${fach}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );
    
    const existing = await checkResponse.json();
    
    if (existing.length > 0) {
      return res.status(200).json({ id: existing[0].id, raum, schrank, fach, message: 'Lagerort existiert bereits' });
    }
    
    const response = await fetch(`${SUPABASE_URL}/rest/v1/lagerorte`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ raum, schrank, fach })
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
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(raum,schrank,fach)`,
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
  const { name, menge, lagerort_id, eingelagert_von } = req.body;
  if (!name || !menge || !lagerort_id) {
    return res.status(400).json({ error: 'Name, Menge und Lagerort-ID sind erforderlich' });
  }
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, menge, lagerort_id, eingelagert_von })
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
  const { name, menge, lagerort_id } = req.body;
  
  if (!name || !menge || !lagerort_id) {
    return res.status(400).json({ error: 'Name, Menge und Lagerort-ID sind erforderlich' });
  }
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, menge, lagerort_id })
    });
    
    await checkSupabaseResponse(response);
    res.status(204).send();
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
  const query = req.query.query || '';
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(raum,schrank,fach)&name=ilike.*${query}*`,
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
// EIN-/AUSLAGERUNG (MIT MENGE)
// ============================================

// POST /api/artikel/:id/ausleihen – Artikel ausleihen (mit Menge)
app.post('/api/artikel/:id/ausleihen', async (req, res) => {
  const { id } = req.params;
  const { benutzer_name, menge } = req.body;
  
  if (!benutzer_name || !menge) {
    return res.status(400).json({ error: 'Benutzername und Menge sind erforderlich' });
  }
  
  try {
    // Erst den aktuellen Artikel laden
    const getResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*&id=eq.${id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );
    
    const artikelData = await checkSupabaseResponse(getResponse);
    
    if (artikelData.length === 0) {
      return res.status(404).json({ error: 'Artikel nicht gefunden' });
    }
    
    const artikel = artikelData[0];
    
    // Prüfen, ob genug Menge vorhanden ist
    if (menge > artikel.menge) {
      return res.status(400).json({ error: `Nur ${artikel.menge} Stück verfügbar` });
    }
    
    const neueMenge = artikel.menge - menge;
    const lagerort_id = artikel.lagerort_id;
    
    // Artikel ausleihen
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        ausgeliehen_von: benutzer_name,
        menge: neueMenge,
        // Lagerort nur auf null setzen, wenn komplett ausgeliehen
        lagerort_id: neueMenge === 0 ? null : lagerort_id
      })
    });
    
    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/artikel/:id/zurueckgeben – Artikel zurückgeben (mit Menge)
app.post('/api/artikel/:id/zurueckgeben', async (req, res) => {
  const { id } = req.params;
  const { benutzer_name, lagerort_id, menge } = req.body;
  
  if (!benutzer_name || !lagerort_id || !menge) {
    return res.status(400).json({ error: 'Benutzername, Lagerort und Menge sind erforderlich' });
  }
  
  try {
    // Erst den aktuellen Artikel laden
    const getResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*&id=eq.${id}`,
      {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`
        }
      }
    );
    
    const artikelData = await checkSupabaseResponse(getResponse);
    
    if (artikelData.length === 0) {
      return res.status(404).json({ error: 'Artikel nicht gefunden' });
    }
    
    const artikel = artikelData[0];
    const neueMenge = artikel.menge + menge;
    
    const response = await fetch(`${SUPABASE_URL}/rest/v1/artikel?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        ausgeliehen_von: null,
        eingelagert_von: benutzer_name,
        menge: neueMenge,
        lagerort_id: lagerort_id
      })
    });
    
    await checkSupabaseResponse(response);
    res.status(204).send();
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artikel/ausgeliehen?name=Max Mustermann – Alle ausgeliehenen Artikel eines Benutzers
app.get('/api/artikel/ausgeliehen', async (req, res) => {
  const name = req.query.name || '';
  
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(raum,schrank,fach)&ausgeliehen_von=eq.${encodeURIComponent(name)}`,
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

// GET /api/artikel/alle-ausgeliehen – Alle ausgeliehenen Artikel (für Admin)
app.get('/api/artikel/alle-ausgeliehen', async (req, res) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/artikel?select=*,lagerorte(raum,schrank,fach)&ausgeliehen_von=not.is.null`,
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

// Start Server
app.listen(PORT, () => {
  console.log(`API läuft auf http://localhost:${PORT}`);
});