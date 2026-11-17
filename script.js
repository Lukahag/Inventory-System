// API-URL
const API_URL = 'http://localhost:5000';

// 🔍 Suchfunktion (für suche.html)
async function searchArtikel() {
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  
  if (!searchInput || !searchResults) return;
  
  const query = searchInput.value.trim();
  if (!query) {
    searchResults.innerHTML = '<p>Bitte gib einen Suchbegriff ein.</p>';
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/search?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    
    if (data.length === 0) {
      searchResults.innerHTML = '<p>Keine Artikel gefunden.</p>';
      return;
    }
    
    searchResults.innerHTML = data.map(item => `
      <div class="result-item">
        <strong>${item.name}</strong> – ${item.menge} Stück<br>
        Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}
      </div>
    `).join('');
  } catch (err) {
    searchResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

// 📦 Verwaltungsfunktionen (für verwaltung.html)
async function loadLagerorte() {
  const lagerorteList = document.getElementById('lagerorteList');
  const lagerortSelect = document.getElementById('lagerortSelect');
  
  if (!lagerorteList || !lagerortSelect) return;
  
  try {
    const res = await fetch(`${API_URL}/api/lagerorte`);
    const data = await res.json();
    
    lagerorteList.innerHTML = '';
    data.forEach(item => {
      const li = document.createElement('li');
      li.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
      lagerorteList.appendChild(li);
    });
    
    lagerortSelect.innerHTML = '<option value="">Wähle Lagerort</option>';
    data.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
      lagerortSelect.appendChild(option);
    });
  } catch (err) {
    console.error('Fehler beim Laden der Lagerorte:', err);
  }
}

async function loadArtikel() {
  const artikelList = document.getElementById('artikelList');
  
  if (!artikelList) return;
  
  try {
    const res = await fetch(`${API_URL}/api/artikel`);
    const data = await res.json();
    
    artikelList.innerHTML = '';
    data.forEach(item => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span><strong>${item.name}</strong> – ${item.menge} Stück<br>
        Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}
        </span>
      `;
      artikelList.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der Artikel:', err);
  }
}

// Event-Listener
document.addEventListener('DOMContentLoaded', () => {
  // Suchseite
  const searchBtn = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchInput');
  
  if (searchBtn) {
    searchBtn.addEventListener('click', searchArtikel);
  }
  
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        searchArtikel();
      }
    });
  }
  
  // Verwaltungsseite
  const addLagerortBtn = document.getElementById('addLagerortBtn');
  const addArtikelBtn = document.getElementById('addArtikelBtn');
  
  if (addLagerortBtn) {
    addLagerortBtn.addEventListener('click', async () => {
      const raumInput = document.getElementById('raumInput');
      const schrankInput = document.getElementById('schrankInput');
      const fachInput = document.getElementById('fachInput');
      
      const raum = raumInput.value.trim();
      const schrank = schrankInput.value.trim();
      const fach = fachInput.value.trim();
      
      if (!raum || !schrank || !fach) {
        alert('Bitte alle Felder ausfüllen');
        return;
      }
      
      try {
        const res = await fetch(`${API_URL}/api/lagerorte`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ raum, schrank, fach })
        });
        const data = await res.json();
        
        if (!res.ok) {
          alert('Fehler: ' + data.error);
          return;
        }
        
        alert('Lagerort hinzugefügt!');
        loadLagerorte();
        raumInput.value = '';
        schrankInput.value = '';
        fachInput.value = '';
      } catch (err) {
        alert('Fehler: ' + err.message);
      }
    });
  }
  
  if (addArtikelBtn) {
    addArtikelBtn.addEventListener('click', async () => {
      const artikelName = document.getElementById('artikelName');
      const artikelMenge = document.getElementById('artikelMenge');
      const lagerortSelect = document.getElementById('lagerortSelect');
      
      const name = artikelName.value.trim();
      const menge = parseInt(artikelMenge.value) || 1;
      const lagerort_id = parseInt(lagerortSelect.value);
      
      if (!name || !lagerort_id) {
        alert('Bitte Artikelname und Lagerort wählen');
        return;
      }
      
      try {
        const res = await fetch(`${API_URL}/api/artikel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, menge, lagerort_id })
        });
        const data = await res.json();
        
        if (!res.ok) {
          alert('Fehler: ' + data.error);
          return;
        }
        
        alert('Artikel hinzugefügt!');
        loadArtikel();
        artikelName.value = '';
        artikelMenge.value = '1';
      } catch (err) {
        alert('Fehler: ' + err.message);
      }
    });
  }
  
  // Initial laden
  loadLagerorte();
  loadArtikel();
});