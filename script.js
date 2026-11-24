// API-URL
const API_URL = 'http://localhost:5000';

// ============================================
// BENUTZER-SESSION
// ============================================
const currentUser = JSON.parse(localStorage.getItem('user'));

function updateUserDisplay() {
  const userDisplay = document.getElementById('userDisplay');
  if (userDisplay) {
    if (currentUser) {
      userDisplay.textContent = `Angemeldet als: ${currentUser.vorname} ${currentUser.nachname}`;
    } else {
      userDisplay.textContent = '';
    }
  }
}

document.addEventListener('DOMContentLoaded', updateUserDisplay);

// ============================================
// ADMIN-ZUGRIFF PRÜFEN
// ============================================
function checkAdminAccess() {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }
  
  if (!currentUser.ist_admin) {
    window.location.href = 'index.html';
    return;
  }
}

// ============================================
// STARTSEITE: LOGIN-STATUS PRÜFEN
// ============================================
function checkLoginStatus() {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  
  if (currentUser) {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const welcomeLoginBtn = document.getElementById('welcomeLoginBtn');
    const welcomeSucheBtn = document.getElementById('welcomeSucheBtn');
    const welcomeVerwaltungBtn = document.getElementById('welcomeVerwaltungBtn');
    const welcomeText = document.getElementById('welcomeText');
    
    if (loginBtn) loginBtn.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'block';
    if (welcomeLoginBtn) welcomeLoginBtn.style.display = 'none';
    if (welcomeSucheBtn) welcomeSucheBtn.style.display = 'block';
    if (welcomeVerwaltungBtn) welcomeVerwaltungBtn.style.display = 'block';
    if (welcomeText) welcomeText.textContent = `Willkommen, ${currentUser.vorname} ${currentUser.nachname}!`;
    
    const adminBtn = document.getElementById('adminBtn');
    if (adminBtn && currentUser.ist_admin) {
      adminBtn.style.display = 'block';
    }
  }
}

// ============================================
// LOGIN-FUNKTIONEN
// ============================================
async function login() {
  const kuerzel = document.getElementById('loginKuerzel').value.trim();
  const passwort = document.getElementById('loginPasswort').value;
  
  if (!kuerzel || !passwort) {
    showMessage('Bitte Kürzel und Passwort eingeben', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kuerzel, passwort })
    });
    const data = await res.json();
    
    if (!res.ok) {
      showMessage(data.error, 'error');
      return;
    }
    
    localStorage.setItem('user', JSON.stringify(data));
    
    if (data.muss_passwort_aendern) {
      window.location.href = 'passwort-aendern.html';
    } else if (data.ist_admin) {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'suche.html';
    }
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

function logout() {
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}

// ============================================
// PASSWORT-ÄNDERUNG
// ============================================
async function passwortAendern() {
  const altesPasswort = document.getElementById('altesPasswort').value;
  const neuesPasswort = document.getElementById('neuesPasswort').value;
  const neuesPasswort2 = document.getElementById('neuesPasswort2').value;
  
  if (!altesPasswort || !neuesPasswort || !neuesPasswort2) {
    showMessage('Bitte alle Felder ausfüllen', 'error');
    return;
  }
  
  if (neuesPasswort !== neuesPasswort2) {
    showMessage('Die neuen Passwörter stimmen nicht überein', 'error');
    return;
  }
  
  if (neuesPasswort.length < 6) {
    showMessage('Passwort muss mindestens 6 Zeichen haben', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/passwort-aendern`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kuerzel: currentUser.kuerzel,
        altes_passwort: altesPasswort,
        neues_passwort: neuesPasswort
      })
    });
    const data = await res.json();
    
    if (!res.ok) {
      showMessage(data.error, 'error');
      return;
    }
    
    showMessage('Passwort erfolgreich geändert!', 'success');
    
    currentUser.muss_passwort_aendern = false;
    localStorage.setItem('user', JSON.stringify(currentUser));
    
    if (currentUser.ist_admin) {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'suche.html';
    }
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// ============================================
// ADMIN-FUNKTIONEN
// ============================================
async function createUser() {
  const vorname = document.getElementById('vornameInput').value.trim();
  const nachname = document.getElementById('nachnameInput').value.trim();
  const initialPasswort = document.getElementById('initialPasswortInput').value;
  
  if (!vorname || !nachname || !initialPasswort) {
    showMessage('Bitte alle Felder ausfüllen', 'error');
    return;
  }
  
  if (initialPasswort.length < 6) {
    showMessage('Initialpasswort muss mindestens 6 Zeichen haben', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/benutzer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vorname, nachname, initialpasswort: initialPasswort })
    });
    const data = await res.json();
    
    if (!res.ok) {
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    const kuerzelOutput = document.getElementById('kuerzelOutput');
    kuerzelOutput.textContent = `Benutzer erstellt! Kürzel: ${data.kuerzel}, Initialpasswort: ${initialPasswort}`;
    
    loadBenutzer();
    
    document.getElementById('vornameInput').value = '';
    document.getElementById('nachnameInput').value = '';
    document.getElementById('initialPasswortInput').value = 'ops2027';
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

async function loadBenutzer() {
  const benutzerList = document.getElementById('benutzerList');
  
  if (!benutzerList) return;
  
  try {
    const res = await fetch(`${API_URL}/api/benutzer`);
    const data = await res.json();
    
    benutzerList.innerHTML = '';
    data.forEach(benutzer => {
      const li = document.createElement('li');
      li.textContent = `${benutzer.vorname} ${benutzer.nachname} - Kürzel: ${benutzer.kuerzel} ${benutzer.ist_admin ? '(Admin)' : ''} ${benutzer.muss_passwort_aendern ? '(Passwort muss geändert werden)' : ''}`;
      benutzerList.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der Benutzer:', err);
  }
}

// Admin: Ausgeliehene Artikel laden
async function loadAusgelieheneArtikel() {
  const ausgelieheneListe = document.getElementById('ausgelieheneListe');
  
  if (!ausgelieheneListe) return;
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/alle-ausgeliehen`);
    const data = await res.json();
    
    ausgelieheneListe.innerHTML = '';
    if (data.length === 0) {
      ausgelieheneListe.innerHTML = '<li>Keine Artikel ausgeliehen.</li>';
      return;
    }
    
    data.forEach(item => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span>
          <strong>${item.name}</strong> - ${item.menge} Stück<br>
          Ausgeliehen von: <strong>${item.ausgeliehen_von}</strong>
        </span>
      `;
      ausgelieheneListe.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der ausgeliehenen Artikel:', err);
  }
}

// ============================================
// SUCHFUNKTION
// ============================================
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
    
    searchResults.innerHTML = data.map(item => {
      let lagerHtml = '';
      if (item.ausgeliehen_von) {
        // Wenn noch Artikel auf dem Lagerplatz sind, zeige den Lagerplatz weiterhin an
        if (item.lagerorte) {
          lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach} (teilweise ausgeliehen)`;
        } else {
          lagerHtml = '<span style="color: #e74c3c;"><strong>Kein Lagerplatz (komplett ausgeliehen)</strong></span>';
        }
      } else {
        lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}`;
      }
      
      return `
        <div class="result-item">
          <strong>${item.name}</strong> - ${item.menge} Stück<br>
          ${lagerHtml}<br>
          ${item.ausgeliehen_von ? `<span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${item.ausgeliehen_von}</span>` : '<span style="color: #28a745;"><strong>Verfügbar</strong></span>'}<br>
          <div class="btn-group">
            <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
              <i class="fa-solid fa-pen"></i> Bearbeiten
            </button>
            ${item.ausgeliehen_von ? 
              `<button class="btn btn-zurueckgeben" onclick="zurueckgeben(${item.id})">
                <i class="fa-solid fa-arrow-left"></i> Zurückgeben
              </button>` : 
              `<button class="btn btn-ausleihen" onclick="ausleihen(${item.id})">
                <i class="fa-solid fa-arrow-right"></i> Ausleihen
              </button>`
            }
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    searchResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

// ============================================
// VERWALTUNGSFUNKTIONEN
// ============================================
async function loadLagerorte() {
  const lagerorteList = document.getElementById('lagerorteList');
  const lagerortSelect = document.getElementById('lagerortSelect');
  const editLagerortSelect = document.getElementById('editLagerortSelect');
  const rueckgabeLagerortSelect = document.getElementById('rueckgabeLagerortSelect');
  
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
    
    if (editLagerortSelect) {
      editLagerortSelect.innerHTML = '<option value="">Wähle Lagerort</option>';
      data.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
        editLagerortSelect.appendChild(option);
      });
    }
    
    if (rueckgabeLagerortSelect) {
      rueckgabeLagerortSelect.innerHTML = '<option value="">Wähle Lagerplatz</option>';
      data.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
        rueckgabeLagerortSelect.appendChild(option);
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
      
      let statusHtml = '';
      let lagerHtml = '';
      
      if (item.ausgeliehen_von) {
        statusHtml = `<span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${item.ausgeliehen_von}</span>`;
        // Wenn noch Artikel auf dem Lagerplatz sind, zeige den Lagerplatz weiterhin an
        if (item.lagerorte) {
          lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach} (teilweise ausgeliehen)`;
        } else {
          lagerHtml = '<span style="color: #e74c3c;"><strong>Kein Lagerplatz (komplett ausgeliehen)</strong></span>';
        }
      } else {
        statusHtml = `<span style="color: #28a745;"><strong>Verfügbar</strong></span>`;
        lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}`;
      }
      
      li.innerHTML = `
        <span>
          <strong>${item.name}</strong> - ${item.menge} Stück<br>
          ${lagerHtml}<br>
          Eingelagert von: ${item.eingelagert_von || 'Unbekannt'}<br>
          ${statusHtml}
        </span>
        <div class="btn-group">
          <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
            <i class="fa-solid fa-pen"></i> Bearbeiten
          </button>
          <button class="btn btn-loeschen" onclick="deleteArtikel(${item.id})">
            <i class="fa-solid fa-trash"></i> Löschen
          </button>
          ${item.ausgeliehen_von ? 
            `<button class="btn btn-zurueckgeben" onclick="zurueckgeben(${item.id})">
              <i class="fa-solid fa-arrow-left"></i> Zurückgeben
            </button>` : 
            `<button class="btn btn-ausleihen" onclick="ausleihen(${item.id})">
              <i class="fa-solid fa-arrow-right"></i> Ausleihen
            </button>`
          }
        </div>
      `;
      artikelList.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der Artikel:', err);
  }
}

// ============================================
// EIN-/AUSLAGERUNG (MIT MENGE)
// ============================================

// Ausleih-Formular öffnen
async function ausleihen(id) {
  const ausleiheForm = document.getElementById('ausleiheForm');
  const ausleiheArtikelId = document.getElementById('ausleiheArtikelId');
  const ausleiheMenge = document.getElementById('ausleiheMenge');
  
  if (!ausleiheForm || !ausleiheArtikelId || !ausleiheMenge) return;
  
  // Artikel-ID setzen
  ausleiheArtikelId.value = id;
  ausleiheMenge.value = 1;
  
  // Formular anzeigen
  ausleiheForm.style.display = 'block';
  ausleiheForm.scrollIntoView({ behavior: 'smooth' });
}

// Ausleihe bestätigen
async function confirmAusleihe() {
  const ausleiheArtikelId = document.getElementById('ausleiheArtikelId');
  const ausleiheMenge = document.getElementById('ausleiheMenge');
  
  const id = parseInt(ausleiheArtikelId.value);
  const menge = parseInt(ausleiheMenge.value) || 1;
  
  if (menge < 1) {
    showMessage('Bitte eine gültige Menge eingeben', 'error');
    return;
  }
  
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    showMessage('Bitte einloggen', 'error');
    return;
  }
  
  const benutzer_name = `${currentUser.vorname} ${currentUser.nachname}`;
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}/ausleihen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name, menge })
    });
    
    if (!res.ok) {
      const data = await res.json();
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel ausgeliehen!', 'success');
    cancelAusleihe();
    loadArtikel();
    searchArtikel();
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// Ausleihe abbrechen
function cancelAusleihe() {
  const ausleiheForm = document.getElementById('ausleiheForm');
  if (ausleiheForm) {
    ausleiheForm.style.display = 'none';
  }
}

// Rückgabe-Formular öffnen
async function zurueckgeben(id) {
  const rueckgabeForm = document.getElementById('rueckgabeForm');
  const rueckgabeArtikelId = document.getElementById('rueckgabeArtikelId');
  const rueckgabeMenge = document.getElementById('rueckgabeMenge');
  const rueckgabeLagerortSelect = document.getElementById('rueckgabeLagerortSelect');
  
  if (!rueckgabeForm || !rueckgabeArtikelId || !rueckgabeMenge || !rueckgabeLagerortSelect) return;
  
  // Artikel-ID setzen
  rueckgabeArtikelId.value = id;
  rueckgabeMenge.value = 1;
  
  // Lagerorte laden
  try {
    const res = await fetch(`${API_URL}/api/lagerorte`);
    const lagerorte = await res.json();
    
    rueckgabeLagerortSelect.innerHTML = '<option value="">Wähle Lagerplatz</option>';
    lagerorte.forEach(lagerort => {
      const option = document.createElement('option');
      option.value = lagerort.id;
      option.textContent = `Raum ${lagerort.raum}, Schrank ${lagerort.schrank}, Fach ${lagerort.fach}`;
      rueckgabeLagerortSelect.appendChild(option);
    });
  } catch (err) {
    showMessage('Fehler beim Laden der Lagerorte: ' + err.message, 'error');
    return;
  }
  
  // Formular anzeigen
  rueckgabeForm.style.display = 'block';
  rueckgabeForm.scrollIntoView({ behavior: 'smooth' });
}

// Rückgabe bestätigen
async function confirmRueckgabe() {
  const rueckgabeArtikelId = document.getElementById('rueckgabeArtikelId');
  const rueckgabeMenge = document.getElementById('rueckgabeMenge');
  const rueckgabeLagerortSelect = document.getElementById('rueckgabeLagerortSelect');
  
  const id = parseInt(rueckgabeArtikelId.value);
  const menge = parseInt(rueckgabeMenge.value) || 1;
  const lagerort_id = parseInt(rueckgabeLagerortSelect.value);
  
  if (!lagerort_id) {
    showMessage('Bitte einen Lagerplatz wählen', 'error');
    return;
  }
  
  if (menge < 1) {
    showMessage('Bitte eine gültige Menge eingeben', 'error');
    return;
  }
  
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    showMessage('Bitte einloggen', 'error');
    return;
  }
  
  const benutzer_name = `${currentUser.vorname} ${currentUser.nachname}`;
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}/zurueckgeben`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name, lagerort_id, menge })
    });
    
    if (!res.ok) {
      const data = await res.json();
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel zurückgegeben!', 'success');
    cancelRueckgabe();
    
    // Alle Seiten aktualisieren
    loadArtikel();
    loadProfil();
    searchArtikel();
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// Rückgabe abbrechen
function cancelRueckgabe() {
  const rueckgabeForm = document.getElementById('rueckgabeForm');
  if (rueckgabeForm) {
    rueckgabeForm.style.display = 'none';
  }
}

// ============================================
// PROFIL
// ============================================
async function loadProfil() {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }
  
  const profilInfo = document.getElementById('profilInfo');
  const meineArtikelList = document.getElementById('meineArtikelList');
  
  if (profilInfo) {
    profilInfo.textContent = `Angemeldet als: ${currentUser.vorname} ${currentUser.nachname} (Kürzel: ${currentUser.kuerzel})`;
  }
  
  if (meineArtikelList) {
    try {
      const name = `${currentUser.vorname} ${currentUser.nachname}`;
      const res = await fetch(`${API_URL}/api/artikel/ausgeliehen?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      
      meineArtikelList.innerHTML = '';
      if (data.length === 0) {
        meineArtikelList.innerHTML = '<li>Keine Artikel ausgeliehen.</li>';
        return;
      }
      
      data.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span><strong>${item.name}</strong> - ${item.menge} Stück<br>
          Kein Lagerplatz (ausgeliehen)
          </span>
          <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${item.id})">
            <i class="fa-solid fa-arrow-left"></i> Zurückgeben
          </button>
        `;
        meineArtikelList.appendChild(li);
      });
    } catch (err) {
      console.error('Fehler beim Laden der ausgeliehenen Artikel:', err);
    }
  }
}

// ============================================
// BEARBEITEN-FUNKTIONEN
// ============================================
async function editArtikel(id) {
  const editForm = document.getElementById('editForm');
  const editArtikelId = document.getElementById('editArtikelId');
  const editArtikelName = document.getElementById('editArtikelName');
  const editArtikelMenge = document.getElementById('editArtikelMenge');
  const editLagerortSelect = document.getElementById('editLagerortSelect');
  
  if (!editForm || !editArtikelId || !editArtikelName || !editArtikelMenge || !editLagerortSelect) return;
  
  try {
    const res = await fetch(`${API_URL}/api/artikel`);
    const data = await res.json();
    const artikel = data.find(item => item.id === id);
    
    if (!artikel) {
      showMessage('Artikel nicht gefunden!', 'error');
      return;
    }
    
    editArtikelId.value = artikel.id;
    editArtikelName.value = artikel.name;
    editArtikelMenge.value = artikel.menge;
    editLagerortSelect.value = artikel.lagerort_id;
    
    editForm.style.display = 'block';
    editForm.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    showMessage('Fehler beim Laden: ' + err.message, 'error');
  }
}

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
    
    // Alle Seiten aktualisieren
    loadArtikel();
    searchArtikel();
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

function cancelEdit() {
  const editForm = document.getElementById('editForm');
  if (editForm) {
    editForm.style.display = 'none';
  }
}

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

// ============================================
// NACHRICHT ANZEIGEN
// ============================================
function showMessage(text, type = 'success') {
  const existing = document.querySelector('.message-toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = `message-toast ${type}`;
  toast.textContent = text;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 500);
  }, 2000);
}

// ============================================
// EVENT-LISTENER
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  // Admin-Seite: Zugriff nur für Admins
  const adminPage = document.getElementById('adminPage');
  if (adminPage) {
    checkAdminAccess();
    loadAusgelieheneArtikel();
  }
  
  // Profil-Seite
  const profilPage = document.getElementById('profilPage');
  if (profilPage) {
    loadProfil();
  }
  
  // Startseite: Login-Status prüfen
  checkLoginStatus();
  
  // Admin-Button nur für Admins anzeigen
  const adminBtn = document.getElementById('adminBtn');
  if (adminBtn && currentUser && currentUser.ist_admin) {
    adminBtn.style.display = 'block';
  }
  
  // Login-Formular
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      login();
    });
  }
  
  // Passwort-Änderung
  const passwortForm = document.getElementById('passwortForm');
  if (passwortForm) {
    passwortForm.addEventListener('submit', (e) => {
      e.preventDefault();
      passwortAendern();
    });
  }
  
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
  
  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.focus();
      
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
  const confirmAusleiheBtn = document.getElementById('confirmAusleiheBtn');
  const cancelAusleiheBtn = document.getElementById('cancelAusleiheBtn');
  const confirmRueckgabeBtn = document.getElementById('confirmRueckgabeBtn');
  const cancelRueckgabeBtn = document.getElementById('cancelRueckgabeBtn');
  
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
        
        // ✅ NICHT res.json() aufrufen, wenn 204
        if (!res.ok) {
          const data = await res.json();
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

  // ✅ HIER kommt die addArtikel-Funktion hin:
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
        
        // ✅ NICHT res.json() aufrufen, wenn 204
        if (!res.ok) {
          const data = await res.json();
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
  
  if (confirmAusleiheBtn) {
    confirmAusleiheBtn.addEventListener('click', confirmAusleihe);
  }
  
  if (cancelAusleiheBtn) {
    cancelAusleiheBtn.addEventListener('click', cancelAusleihe);
  }
  
  if (confirmRueckgabeBtn) {
    confirmRueckgabeBtn.addEventListener('click', confirmRueckgabe);
  }
  
  if (cancelRueckgabeBtn) {
    cancelRueckgabeBtn.addEventListener('click', cancelRueckgabe);
  }
  
  // Admin-Seite
  const createUserBtn = document.getElementById('createUserBtn');
  if (createUserBtn) {
    createUserBtn.addEventListener('click', createUser);
    loadBenutzer();
  }
  
  // Initial laden
  loadLagerorte();
  loadArtikel();
});