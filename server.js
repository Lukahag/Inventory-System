const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ CORS komplett offen
app.use(cors());
app.use(express.json());

// Supabase REST API
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

// 🔥 Hilfsfunktion: Supabase-Antwort prüfen
async function checkSupabaseResponse(response) {
  const text = await response.text();
  console.log('Supabase Status:', response.status);
  console.log('Supabase Antwort:', text);
  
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

// POST /api/lagerorte – ✅ MIT `fach`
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
    
    const data = await checkSupabaseResponse(response);
    res.status(201).json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artikel – ✅ MIT Lagerort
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
  const { name, menge, lagerort_id } = req.body;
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
      body: JSON.stringify({ name, menge, lagerort_id })
    });
    
    const data = await checkSupabaseResponse(response);
    res.status(201).json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artikel/search – ✅ MIT Lagerort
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

// Start Server

// PUT /api/artikel/:id – Artikel bearbeiten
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
    
    const data = await checkSupabaseResponse(response);
    res.json(data);
  } catch (err) {
    console.error('Server Fehler:', err);
    res.status(500).json({ error: err.message });
  }
});


app.listen(PORT, () => {
  console.log(`🚀 API läuft auf http://localhost:${PORT}`);
});