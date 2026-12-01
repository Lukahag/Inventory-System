// API-URL
const API_URL = 'http://localhost:5000';

// ============================================
// PASSWORT ANZEIGEN / VERBERGEN
// ============================================
function togglePassword(inputId, button) {
  const input = document.getElementById(inputId);
  const icon = button.querySelector('i');
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
}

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
    const res = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const data = await res.json();
    
    ausgelieheneListe.innerHTML = '';
    if (data.length === 0) {
      ausgelieheneListe.innerHTML = '<li>Keine Artikel ausgeliehen.</li>';
      return;
    }
    
    data.forEach(ausleihe => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span>
          <strong>${ausleihe.artikel.name}</strong> - ${ausleihe.menge} Stück<br>
          Ausgeliehen von: <strong>${ausleihe.benutzer_name}</strong><br>
          Ausgeliehen am: ${new Date(ausleihe.ausgeliehen_am).toLocaleDateString()}
        </span>
        <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${ausleihe.id})">
          <i class="fa-solid fa-arrow-left"></i> Zurückgeben
        </button>
      `;
      ausgelieheneListe.appendChild(li);
    });
  } catch (err) {
    console.error('Fehler beim Laden der ausgeliehenen Artikel:', err);
  }
}

// ============================================
// SUCHFUNKTION (ARTIKEL)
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
    // 1. Verfügbare Artikel suchen (nur menge > 0)
    const resArtikel = await fetch(`${API_URL}/api/artikel/search?query=${encodeURIComponent(query)}`);
    const artikelData = await resArtikel.json();
    const verfuegbareArtikel = artikelData.filter(item => item.menge > 0);
    
    // 2. Aktive Ausleihen laden
    const resAusleihen = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihenData = await resAusleihen.json();
    
    // 3. Ausleihen filtern (nach Suchbegriff)
    const gefilterteAusleihen = ausleihenData.filter(a => 
      a.artikel && a.artikel.name.toLowerCase().includes(query.toLowerCase())
    );
    
    // 4. Ergebnisse zusammenbauen
    let html = '';
    
    // Verfügbare Artikel
    verfuegbareArtikel.forEach(item => {
      let lagerHtml = '';
      let mengeHtml = '';
      
      const kategorieHtml = item.kategorie === 'verbrauch' 
        ? '<span style="color: #ff9800;"><strong>Verbrauchsgut</strong></span>' 
        : '<span style="color: #3498db;"><strong>Gebrauchsgut</strong></span>';
      
      if (item.kategorie === 'verbrauch') {
        mengeHtml = '';
      } else {
        mengeHtml = ` - ${item.menge} Stück`;
      }
      
      if (item.lagerorte) {
        lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}`;
      } else {
        lagerHtml = '<span style="color: #e74c3c;"><strong>Kein Lagerplatz zugewiesen</strong></span>';
      }
      
      let buttonsHtml = '';
      if (item.kategorie === 'verbrauch') {
        buttonsHtml = `
          <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
            <i class="fa-solid fa-pen"></i> Bearbeiten
          </button>
        `;
      } else {
        buttonsHtml = `
          <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
            <i class="fa-solid fa-pen"></i> Bearbeiten
          </button>
          <button class="btn btn-ausleihen" onclick="ausleihen(${item.id})">
            <i class="fa-solid fa-arrow-right"></i> Ausleihen
          </button>
        `;
      }
      
      html += `
        <div class="result-item" data-artikel-id="${item.id}">
          <strong>${item.name}</strong>${mengeHtml}<br>
          ${kategorieHtml}<br>
          ${lagerHtml}<br>
          <span style="color: #28a745;"><strong>Verfügbar</strong></span><br>
          <div class="btn-group">
            ${buttonsHtml}
          </div>
        </div>
      `;
    });
    
    // Ausgeliehene Artikel
    gefilterteAusleihen.forEach(ausleihe => {
      const currentUser = JSON.parse(localStorage.getItem('user'));
      const ist_meine = currentUser && `${currentUser.vorname} ${currentUser.nachname}` === ausleihe.benutzer_name;
      const ist_admin = currentUser && currentUser.ist_admin;
      
      html += `
        <div class="result-item" style="background-color: #fff3cd; border-color: #ffc107;" data-artikel-id="${ausleihe.artikel_id}">
          <strong>${ausleihe.artikel.name}</strong> - ${ausleihe.menge} Stück<br>
          <span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${ausleihe.benutzer_name}</span><br>
          <div class="btn-group">
            ${(ist_meine || ist_admin) ? 
              `<button class="btn btn-zurueckgeben" onclick="zurueckgeben(${ausleihe.id})">
                <i class="fa-solid fa-arrow-left"></i> Zurückgeben
              </button>` : 
              ''
            }
          </div>
        </div>
      `;
    });
    
    if (html === '') {
      searchResults.innerHTML = '<p>Keine Artikel gefunden.</p>';
    } else {
      searchResults.innerHTML = html;
    }
    
  } catch (err) {
    searchResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

// ============================================
// LAGERPLATZ-SUCHE
// ============================================
async function searchLagerplatz() {
  const lagerplatzInput = document.getElementById('lagerplatzInput');
  const lagerplatzResults = document.getElementById('lagerplatzResults');
  
  if (!lagerplatzInput || !lagerplatzResults) return;
  
  const query = lagerplatzInput.value.trim();
  if (!query) {
    lagerplatzResults.innerHTML = '<p>Bitte gib eine Zahlenkombination ein (z.B. 3,1,1).</p>';
    return;
  }
  
  const parts = query.split(/[,;\-\s]+/);
  
  if (parts.length !== 3) {
    lagerplatzResults.innerHTML = '<p>Bitte gib die Kombination als "Raum, Schrank, Fach" ein (z.B. 3,1,1).</p>';
    return;
  }
  
  const raum = parts[0].trim();
  const schrank = parts[1].trim();
  const fach = parts[2].trim();
  
  try {
    const res = await fetch(`${API_URL}/api/lagerplatz/suche?raum=${encodeURIComponent(raum)}&schrank=${encodeURIComponent(schrank)}&fach=${encodeURIComponent(fach)}`);
    const data = await res.json();
    
    if (data.length === 0) {
      lagerplatzResults.innerHTML = '<p>Keine Artikel auf diesem Lagerplatz gefunden.</p>';
      return;
    }
    
    lagerplatzResults.innerHTML = data.map(item => {
      let statusHtml = '';
      if (item.ausgeliehen_von) {
        statusHtml = `<span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${item.ausgeliehen_von}</span>`;
      } else {
        statusHtml = '<span style="color: #28a745;"><strong>Verfügbar</strong></span>';
      }
      
      return `
        <div class="result-item">
          <strong>${item.name}</strong> - ${item.menge} Stück<br>
          Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}<br>
          ${statusHtml}<br>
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
    lagerplatzResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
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
  
  if (!lagerorteList && !lagerortSelect && !editLagerortSelect && !rueckgabeLagerortSelect) return;
  
  try {
    const res = await fetch(`${API_URL}/api/lagerorte`);
    const data = await res.json();
    
    if (lagerorteList) {
      lagerorteList.innerHTML = '';
      data.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span>Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}</span>
          <button class="btn btn-loeschen" onclick="deleteLagerort(${item.id})">
            <i class="fa-solid fa-trash"></i> Löschen
          </button>
        `;
        lagerorteList.appendChild(li);
      });
    }
    
    if (lagerortSelect) {
      lagerortSelect.innerHTML = '<option value="">Wähle Lagerort</option>';
      data.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = `Raum ${item.raum}, Schrank ${item.schrank}, Fach ${item.fach}`;
        lagerortSelect.appendChild(option);
      });
    }
    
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
    
    // Nur Artikel mit menge > 0 anzeigen
    const verfuegbareArtikel = data.filter(item => item.menge > 0);
    
    verfuegbareArtikel.forEach(item => {
      const li = document.createElement('li');
      li.setAttribute('data-artikel-id', item.id);
      
      let statusHtml = '';
      let lagerHtml = '';
      let mengeHtml = '';
      
      const kategorieHtml = item.kategorie === 'verbrauch' 
        ? '<span style="color: #ff9800;"><strong>Verbrauchsgut</strong></span>' 
        : '<span style="color: #3498db;"><strong>Gebrauchsgut</strong></span>';
      
      if (item.kategorie === 'verbrauch') {
        mengeHtml = '';
      } else {
        mengeHtml = ` - ${item.menge} Stück`;
      }
      
      if (item.lagerorte) {
        lagerHtml = `Lager: Raum ${item.lagerorte.raum}, Schrank ${item.lagerorte.schrank}, Fach ${item.lagerorte.fach}`;
      } else {
        lagerHtml = '<span style="color: #e74c3c;"><strong>Kein Lagerplatz zugewiesen</strong></span>';
      }
      
      if (item.ausgeliehen_von) {
        statusHtml = `<span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${item.ausgeliehen_von}</span>`;
        if (item.lagerorte) {
          lagerHtml += ' (teilweise ausgeliehen)';
        }
      } else {
        statusHtml = `<span style="color: #28a745;"><strong>Verfügbar</strong></span>`;
      }
      
      const keywordsHtml = item.keywords ? `<br>Keywords: ${item.keywords}` : '';
      
      let buttonsHtml = '';
      if (item.kategorie === 'verbrauch') {
        buttonsHtml = `
          <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
            <i class="fa-solid fa-pen"></i> Bearbeiten
          </button>
          <button class="btn btn-loeschen" onclick="deleteArtikel(${item.id})">
            <i class="fa-solid fa-trash"></i> Löschen
          </button>
        `;
      } else {
        buttonsHtml = `
          <button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})">
            <i class="fa-solid fa-pen"></i> Bearbeiten
          </button>
          <button class="btn btn-loeschen" onclick="deleteArtikel(${item.id})">
            <i class="fa-solid fa-trash"></i> Löschen
          </button>
          <button class="btn btn-ausleihen" onclick="ausleihen(${item.id})">
            <i class="fa-solid fa-arrow-right"></i> Ausleihen
          </button>
        `;
      }
      
      li.innerHTML = `
        <span>
          <strong>${item.name}</strong>${mengeHtml}<br>
          ${kategorieHtml}<br>
          ${lagerHtml}<br>
          Eingelagert von: ${item.eingelagert_von || 'Unbekannt'}<br>
          ${statusHtml}
          ${keywordsHtml}
        </span>
        <div class="btn-group">
          ${buttonsHtml}
        </div>
      `;
      artikelList.appendChild(li);
    });
    
    // Ausgeliehene Artikel (aus der ausleihen-Tabelle)
    const resAusleihen = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihenData = await resAusleihen.json();
    
    ausleihenData.forEach(ausleihe => {
      const li = document.createElement('li');
      li.setAttribute('data-artikel-id', ausleihe.artikel_id);
      li.style.backgroundColor = '#fff3cd';
      li.style.borderColor = '#ffc107';
      
      li.innerHTML = `
        <span>
          <strong>${ausleihe.artikel.name}</strong> - ${ausleihe.menge} Stück<br>
          <span style="color: #e74c3c;"><strong>In Benutzung von:</strong> ${ausleihe.benutzer_name}</span>
        </span>
        <div class="btn-group">
          <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${ausleihe.id})">
            <i class="fa-solid fa-arrow-left"></i> Zurückgeben
          </button>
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
  // Prüfen, ob bereits ein Formular offen ist
  const existingForm = document.querySelector('.inline-form');
  if (existingForm) existingForm.remove();
  
  // Artikel-Element finden
  const artikelElement = document.querySelector(`[data-artikel-id="${id}"]`);
  if (!artikelElement) return;
  
  // Formular erstellen
  const form = document.createElement('div');
  form.className = 'edit-form inline-form';
  form.innerHTML = `
    <h3>Artikel ausleihen</h3>
    <div class="form-group">
      <input type="number" id="ausleiheMenge" placeholder="Menge" min="1" value="1" />
      <button class="btn btn-bestaetigen" onclick="confirmAusleihe(${id})">
        <i class="fa-solid fa-check"></i> Ausleihen
      </button>
      <button class="btn btn-abbrechen" onclick="cancelInlineForm()">
        <i class="fa-solid fa-xmark"></i> Abbrechen
      </button>
    </div>
  `;
  
  // Formular unter dem Artikel einfügen
  artikelElement.appendChild(form);
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Ausleihe bestätigen
async function confirmAusleihe(id) {
  const mengeInput = document.querySelector('.inline-form #ausleiheMenge');
  const menge = parseInt(mengeInput.value) || 1;
  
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
    const res = await fetch(`${API_URL}/api/ausleihen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artikel_id: id, benutzer_name, menge })
    });
    
    if (!res.ok) {
      const data = await res.json();
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel ausgeliehen!', 'success');
    cancelInlineForm();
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

// Rückgabe-Formular öffnen (mit vorgeschlagenem Lagerplatz)
async function zurueckgeben(id) {
  const rueckgabeForm = document.getElementById('rueckgabeForm');
  const rueckgabeArtikelId = document.getElementById('rueckgabeArtikelId');
  const rueckgabeMenge = document.getElementById('rueckgabeMenge');
  const rueckgabeLagerortSelect = document.getElementById('rueckgabeLagerortSelect');
  
  if (!rueckgabeForm || !rueckgabeArtikelId || !rueckgabeMenge || !rueckgabeLagerortSelect) return;
  
  rueckgabeArtikelId.value = id;
  rueckgabeMenge.value = 1;
  
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihen = await res.json();
    const ausleihe = ausleihen.find(item => item.id === id);
    
    if (!ausleihe) {
      showMessage('Ausleihe nicht gefunden!', 'error');
      return;
    }
    
    const lagerorteRes = await fetch(`${API_URL}/api/lagerorte`);
    const lagerorte = await lagerorteRes.json();
    
    rueckgabeLagerortSelect.innerHTML = '<option value="">Wähle Lagerplatz</option>';
    lagerorte.forEach(lagerort => {
      const option = document.createElement('option');
      option.value = lagerort.id;
      option.textContent = `Raum ${lagerort.raum}, Schrank ${lagerort.schrank}, Fach ${lagerort.fach}`;
      
      if (ausleihe.lagerort_id === lagerort.id) {
        option.selected = true;
      }
      
      rueckgabeLagerortSelect.appendChild(option);
    });
  } catch (err) {
    showMessage('Fehler beim Laden: ' + err.message, 'error');
    return;
  }
  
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
  
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    showMessage('Bitte einloggen', 'error');
    return;
  }
  
  const benutzer_name = `${currentUser.vorname} ${currentUser.nachname}`;
  const ist_admin = currentUser.ist_admin || false;
  
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/${id}/zurueckgeben`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name, lagerort_id, ist_admin })
    });
    
    if (!res.ok) {
      const data = await res.json();
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel zurückgegeben!', 'success');
    cancelRueckgabe();
    
    loadArtikel();
    loadProfil();
    searchArtikel();
    loadAusgelieheneArtikel(); // Admin-Liste aktualisieren
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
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
  
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) {
    showMessage('Bitte einloggen', 'error');
    return;
  }
  
  const benutzer_name = `${currentUser.vorname} ${currentUser.nachname}`;
  const ist_admin = currentUser.ist_admin || false;
  
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/${id}/zurueckgeben`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name, lagerort_id, ist_admin })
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
    loadAusgelieheneArtikel(); // 🔥 Admin-Liste aktualisieren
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
      const res = await fetch(`${API_URL}/api/ausleihen/benutzer?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      
      meineArtikelList.innerHTML = '';
      if (data.length === 0) {
        meineArtikelList.innerHTML = '<li>Keine Artikel ausgeliehen.</li>';
        return;
      }
      
      data.forEach(ausleihe => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span><strong>${ausleihe.artikel.name}</strong> - ${ausleihe.menge} Stück<br>
          Ausgeliehen am: ${new Date(ausleihe.ausgeliehen_am).toLocaleDateString()}
          </span>
          <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${ausleihe.id})">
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
  // Prüfen, ob bereits ein Formular offen ist
  const existingForm = document.querySelector('.inline-form');
  if (existingForm) existingForm.remove();
  
  // Artikel-Element finden
  const artikelElement = document.querySelector(`[data-artikel-id="${id}"]`);
  if (!artikelElement) return;
  
  // Artikel laden
  const res = await fetch(`${API_URL}/api/artikel`);
  const data = await res.json();
  const artikel = data.find(item => item.id === id);
  
  if (!artikel) {
    showMessage('Artikel nicht gefunden!', 'error');
    return;
  }
  
  // Lagerorte laden
  const lagerorteRes = await fetch(`${API_URL}/api/lagerorte`);
  const lagerorte = await lagerorteRes.json();
  
  // Formular erstellen
  const form = document.createElement('div');
  form.className = 'edit-form inline-form';
  form.innerHTML = `
    <h3>Artikel bearbeiten</h3>
    <div class="form-group">
      <input type="text" id="editArtikelName" value="${artikel.name}" placeholder="Artikelname" />
      <input type="text" id="editArtikelKeywords" value="${artikel.keywords || ''}" placeholder="Keywords" />
      <input type="number" id="editArtikelMenge" value="${artikel.menge}" min="1" />
      <select id="editLagerortSelect">
        ${lagerorte.map(l => `<option value="${l.id}" ${l.id === artikel.lagerort_id ? 'selected' : ''}>Raum ${l.raum}, Schrank ${l.schrank}, Fach ${l.fach}</option>`).join('')}
      </select>
      <select id="editArtikelKategorie">
        <option value="gebrauch" ${artikel.kategorie === 'gebrauch' ? 'selected' : ''}>Gebrauchsgut</option>
        <option value="verbrauch" ${artikel.kategorie === 'verbrauch' ? 'selected' : ''}>Verbrauchsgut</option>
      </select>
      <button class="btn btn-speichern" onclick="saveEdit(${id})">
        <i class="fa-solid fa-floppy-disk"></i> Speichern
      </button>
      <button class="btn btn-abbrechen" onclick="cancelInlineForm()">
        <i class="fa-solid fa-xmark"></i> Abbrechen
      </button>
    </div>
  `;
  
  // Formular unter dem Artikel einfügen
  artikelElement.appendChild(form);
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function saveEdit(id) {
  const form = document.querySelector('.inline-form');
  const name = form.querySelector('#editArtikelName').value.trim();
  const keywords = form.querySelector('#editArtikelKeywords').value.trim();
  const menge = parseInt(form.querySelector('#editArtikelMenge').value) || 1;
  const lagerort_id = parseInt(form.querySelector('#editLagerortSelect').value);
  const kategorie = form.querySelector('#editArtikelKategorie').value;
  
  if (!name || !lagerort_id) {
    showMessage('Bitte alle Felder ausfüllen', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, menge, lagerort_id, keywords, kategorie })
    });
    
    if (!res.ok) {
      const data = await res.json();
      showMessage('Fehler: ' + data.error, 'error');
      return;
    }
    
    showMessage('Artikel aktualisiert!', 'success');
    cancelInlineForm();
    loadArtikel();
    searchArtikel();
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

function cancelInlineForm() {
  const existingForm = document.querySelector('.inline-form');
  if (existingForm) existingForm.remove();
}

function cancelEdit() {
  const editForm = document.getElementById('editForm');
  if (editForm) {
    editForm.style.display = 'none';
  }
}

// ============================================
// LÖSCHEN-FUNKTIONEN (MIT BESTÄTIGUNG)
// ============================================
async function deleteArtikel(id) {
  if (!confirm('Löschung bestätigen? Möchtest du diesen Artikel wirklich löschen?')) {
    return;
  }
  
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

async function deleteLagerort(id) {
  if (!confirm('Löschung bestätigen? Möchtest du diesen Lagerplatz wirklich löschen?')) {
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/api/lagerorte/${id}`, {
      method: 'DELETE'
    });
    
    if (res.ok) {
      showMessage('Lagerplatz gelöscht!', 'success');
      loadLagerorte();
    } else {
      showMessage('Fehler beim Löschen', 'error');
    }
  } catch (err) {
    showMessage('Fehler: ' + err.message, 'error');
  }
}

// ============================================
// TOGGLE-FUNKTION
// ============================================
function toggleSection(sectionId) {
  const section = document.getElementById(sectionId);
  const button = section.previousElementSibling;
  
  if (section.classList.contains('open')) {
    section.classList.remove('open');
    button.classList.remove('active');
  } else {
    section.classList.add('open');
    button.classList.add('active');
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
  
  // Lagerplatz-Suche
  const lagerplatzSearchBtn = document.getElementById('lagerplatzSearchBtn');
  const lagerplatzInput = document.getElementById('lagerplatzInput');
  
  if (lagerplatzSearchBtn) {
    lagerplatzSearchBtn.addEventListener('click', searchLagerplatz);
  }
  
  if (lagerplatzInput) {
    lagerplatzInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        searchLagerplatz();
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
  
  if (addArtikelBtn) {
    addArtikelBtn.addEventListener('click', async () => {
      const artikelName = document.getElementById('artikelName');
      const artikelKeywords = document.getElementById('artikelKeywords');
      const artikelMenge = document.getElementById('artikelMenge');
      const lagerortSelect = document.getElementById('lagerortSelect');
      const artikelKategorie = document.getElementById('artikelKategorie');
      
      const name = artikelName.value.trim();
      const keywords = artikelKeywords.value.trim();
      const menge = parseInt(artikelMenge.value) || 1;
      const lagerort_id = parseInt(lagerortSelect.value);
      const kategorie = artikelKategorie.value;
      
      if (!name || !lagerort_id) {
        showMessage('Bitte Artikelname und Lagerort wählen', 'error');
        return;
      }
      
      try {
        const res = await fetch(`${API_URL}/api/artikel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, menge, lagerort_id, keywords, kategorie })
        });
        
        if (!res.ok) {
          const data = await res.json();
          showMessage('Fehler: ' + data.error, 'error');
          return;
        }
        
        showMessage('Artikel hinzugefügt!', 'success');
        loadArtikel();
        artikelName.value = '';
        artikelKeywords.value = '';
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