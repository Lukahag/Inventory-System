// API-URL
const API_URL = 'http://localhost:5000';

// Suchfunktion (für suche.html)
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
        <strong>${item.name}</strong> - ${item.menge} Stück<br>
        Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}
      </div>
    `).join('');
  } catch (err) {
    searchResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

// Verwaltungsfunktionen (für verwaltung.html)
async function loadLagerorte() {
  const lagerorteList = document.getElementById('lagerorteList');
  const lagerortSelect = document.getElementById('lagerortSelect');
  const editLagerortSelect = document.getElementById('editLagerortSelect');
  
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
    
    // Dropdown für neues Formular
    lagerortSelect.innerHTML = '<option value="">Wähle Lagerort</option>';
    data.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
      lagerortSelect.appendChild(option);
    });
    
    // Dropdown für Bearbeiten-Formular
    if (editLagerortSelect) {
      editLagerortSelect.innerHTML = '<option value="">Wähle Lagerort</option>';
      data.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
        editLagerortSelect.appendChild(option);
      });
    }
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
        <span><strong>${item.name}</strong> - ${item.menge} Stück<br>
        Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}
        </span>
        <div>
          <button class="edit-btn" onclick="editArtikel(${item.id})">Bearbeiten</button>
          <button onclick="deleteArtikel(${item.id})">Löschen</button>
        </div>
      `;
      artikelList.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der Artikel:', err);
  }
}

// Bearbeiten-Funktion
async function editArtikel(id) {
  const editForm = document.getElementById('editForm');
  const editArtikelId = document.getElementById('editArtikelId');
  const editArtikelName = document.getElementById('editArtikelName');
  const editArtikelMenge = document.getElementById('editArtikelMenge');
  const editLagerortSelect = document.getElementById('editLagerortSelect');
  
  try {
    // Artikel laden
    const res = await fetch(`${API_URL}/api/artikel`);
    const data = await res.json();
    const artikel = data.find(item => item.id === id);
    
    if (!artikel) {
      showMessage('Artikel nicht gefunden!', 'error');
      return;
    }
    
    // Formular ausfüllen
    editArtikelId.value = artikel.id;
    editArtikelName.value = artikel.name;
    editArtikelMenge.value = artikel.menge;
    editLagerortSelect.value = artikel.lagerort_id;
    
    // Formular anzeigen
    editForm.style.display = 'block';
    editForm.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    showMessage('Fehler beim Laden: ' + err.message, 'error');
  }
}

// Speichern-Funktion
async function saveEdit() {
  const editArtikelId = document.getElementById('editArtikelId');
  const editArtikelName = document.getElementById('editArtikelName');
  const editArtikelMenge = document.getElementById('editArtikelMenge');
  const editLagerortSelect = document.getElementById('editLagerortSelect');
  
  const id = parseInt(editArtikelId.value);
  const name = editArtikelName.value.trim();
  const menge = parseInt(editArtikelMenge.value) || 1;
  const lagerort_id = parseInt(editLagerortSelect.value);
  
  if (!name || !lagerort_id) {
    showMessage('Bitte alle Felder ausfüllen', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, menge, lagerort_id })
    });
    const data = await res.json();
    
    if (!res.ok) {
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel aktualisiert!', 'success');
    cancelEdit();
    loadArtikel();
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// Abbrechen-Funktion
function cancelEdit() {
  const editForm = document.getElementById('editForm');
  editForm.style.display = 'none';
}

// Löschen-Funktion
async function deleteArtikel(id) {
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}`, {
      method: 'DELETE'
    });
    
    if (res.ok) {
      showMessage('Artikel gelöscht!', 'success');
      loadArtikel();
    } else {
      showMessage('Fehler beim Löschen', 'error');
    }
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// Nachricht anzeigen (statt alert)
function showMessage(text, type = 'success') {
  // Bestehende Nachricht entfernen
  const existing = document.querySelector('.message-toast');
  if (existing) existing.remove();
  
  // Neue Nachricht erstellen
  const toast = document.createElement('div');
  toast.className = `message-toast ${type}`;
  toast.textContent = text;
  document.body.appendChild(toast);
  
  // Nach 2 Sekunden ausblenden
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 500);
  }, 2000);
}

// Event-Listener
document.addEventListener('DOMContentLoaded', () => {
  // Suchseite
  const searchBtn = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  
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
  
  // X-Button zum Löschen der Sucheingabe
  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.focus();
      
      // Ergebnisse leeren
      const searchResults = document.getElementById('searchResults');
      if (searchResults) {
        searchResults.innerHTML = '';
      }
    });
  }
  
  // Verwaltungsseite
  const addLagerortBtn = document.getElementById('addLagerortBtn');
  const addArtikelBtn = document.getElementById('addArtikelBtn');
  const saveEditBtn = document.getElementById('saveEditBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  
  if (addLagerortBtn) {
    addLagerortBtn.addEventListener('click', async () => {
      const raumInput = document.getElementById('raumInput');
      const schrankInput = document.getElementById('schrankInput');
      const fachInput = document.getElementById('fachInput');
      
      const raum = raumInput.value.trim();
      const schrank = schrankInput.value.trim();
      const fach = fachInput.value.trim();
      
      if (!raum || !schrank || !fach) {
        showMessage('Bitte alle Felder ausfüllen', 'error');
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
          showMessage('Fehler: ' + data.error, 'error');
          return;
        }
        
        showMessage('Lagerort hinzugefügt!', 'success');
        loadLagerorte();
        raumInput.value = '';
        schrankInput.value = '';
        fachInput.value = '';
      } catch (err) {
        showMessage('Fehler: ' + err.message, 'error');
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
        showMessage('Bitte Artikelname und Lagerort wählen', 'error');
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
          showMessage('Fehler: ' + data.error, 'error');
          return;
        }
        
        showMessage('Artikel hinzugefügt!', 'success');
        loadArtikel();
        artikelName.value = '';
        artikelMenge.value = '1';
      } catch (err) {
        showMessage('Fehler: ' + err.message, 'error');
      }
    });
  }
  
  if (saveEditBtn) {
    saveEditBtn.addEventListener('click', saveEdit);
  }
  
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', cancelEdit);
  }
  
  // Initial laden
  loadLagerorte();
  loadArtikel();
});