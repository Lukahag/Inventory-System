// API-URL
const API_URL = '';;

// ============================================
// ZUGRIFFSSCHUTZ
// ============================================
function checkAccess() {
  const user = JSON.parse(localStorage.getItem('user'));
  const currentPage = window.location.pathname.split('/').pop();
  
  // Seiten, die OHNE Login erlaubt sind
  const erlaubteSeiten = ['index.html', 'login.html', 'passwort-aendern.html'];
  
  // Wenn nicht angemeldet und Seite nicht erlaubt → zur Login-Seite
  if (!user && !erlaubteSeiten.includes(currentPage)) {
    window.location.href = 'login.html';
    return;
  }
  
  // Wenn angemeldet und auf Login-Seite → zur Startseite
  if (user && currentPage === 'login.html') {
    window.location.href = 'index.html';
    return;
  }
}

// ============================================
// MOBILES MENÜ
// ============================================
function toggleMenu() {
  const nav = document.getElementById('mainNav');
  const icon = document.querySelector('.menu-toggle i');
  if (!nav) return;
  nav.classList.toggle('open');
  if (icon) {
    icon.classList.toggle('fa-bars');
    icon.classList.toggle('fa-xmark');
  }
}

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
    userDisplay.textContent = currentUser
      ? `Angemeldet als: ${currentUser.vorname} ${currentUser.nachname}`
      : '';
  }
}

document.addEventListener('DOMContentLoaded', updateUserDisplay);

// ============================================
// HILFSFUNKTION: LAGER-INFO EINES ARTIKELS
// ============================================
function getArtikelLagerInfo(item) {
  if (item.boxen) {
    if (item.boxen.ausgeliehen_von) {
      return `<span style="color:#e74c3c;"><strong>In Box ${item.boxen.code}</strong> – ausgeliehen von ${item.boxen.ausgeliehen_von}</span>`;
    }
    const boxLager = item.boxen.lagerorte ? item.boxen.lagerorte.code : 'kein Lagerplatz';
    return `<strong>In Box ${item.boxen.code}</strong> (Lagerplatz: ${boxLager})`;
  }
  if (item.lagerorte) {
    return `Lagerplatz: ${item.lagerorte.code}`;
  }
  return '<span style="color:#e74c3c;"><strong>Kein Lagerplatz zugewiesen</strong></span>';
}

// ============================================
// ADMIN-ZUGRIFF
// ============================================
function checkAdminAccess() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { window.location.href = 'login.html'; return; }
  if (!user.ist_admin) { window.location.href = 'index.html'; return; }
}

// ============================================
// STARTSEITE
// ============================================
function checkLoginStatus() {
  const user = JSON.parse(localStorage.getItem('user'));

  const navLogin = document.getElementById('navLogin');
  const navSuche = document.getElementById('navSuche');
  const navVerwaltung = document.getElementById('navVerwaltung');
  const navProfil = document.getElementById('navProfil');
  const navAdmin = document.getElementById('navAdmin');
  const navLogout = document.getElementById('navLogout');

  if (user) {
    // Angemeldet → Login verstecken, Rest zeigen
    if (navLogin) navLogin.style.display = 'none';
    if (navSuche) navSuche.style.display = 'flex';
    if (navVerwaltung) navVerwaltung.style.display = 'flex';
    if (navProfil) navProfil.style.display = 'flex';
    if (navLogout) navLogout.style.display = 'flex';
    if (navAdmin) navAdmin.style.display = user.ist_admin ? 'flex' : 'none';
  } else {
    // Nicht angemeldet → NUR Login zeigen
    if (navLogin) navLogin.style.display = 'flex';
    if (navSuche) navSuche.style.display = 'none';
    if (navVerwaltung) navVerwaltung.style.display = 'none';
    if (navProfil) navProfil.style.display = 'none';
    if (navAdmin) navAdmin.style.display = 'none';
    if (navLogout) navLogout.style.display = 'none';
  }

  // Startseite: Willkommens-Buttons
  const welcomeLoginBtn = document.getElementById('welcomeLoginBtn');
  const welcomeSucheBtn = document.getElementById('welcomeSucheBtn');
  const welcomeVerwaltungBtn = document.getElementById('welcomeVerwaltungBtn');
  const welcomeText = document.getElementById('welcomeText');

  if (user) {
    if (welcomeLoginBtn) welcomeLoginBtn.style.display = 'none';
    if (welcomeSucheBtn) welcomeSucheBtn.style.display = 'block';
    if (welcomeVerwaltungBtn) welcomeVerwaltungBtn.style.display = 'block';
    if (welcomeText) welcomeText.textContent = `Willkommen, ${user.vorname} ${user.nachname}!`;
  } else {
    if (welcomeLoginBtn) welcomeLoginBtn.style.display = 'block';
    if (welcomeSucheBtn) welcomeSucheBtn.style.display = 'none';
    if (welcomeVerwaltungBtn) welcomeVerwaltungBtn.style.display = 'none';
    if (welcomeText) welcomeText.textContent = 'Bitte melde dich an, um fortzufahren:';
  }
}

// ============================================
// LOGIN
// ============================================
async function login() {
  const kuerzel = document.getElementById('loginKuerzel').value.trim();
  const passwort = document.getElementById('loginPasswort').value;
  if (!kuerzel || !passwort) { showMessage('Bitte Kürzel und Passwort eingeben', 'error'); return; }
  try {
    const res = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kuerzel, passwort })
    });
    const data = await res.json();
    if (!res.ok) { showMessage(data.error, 'error'); return; }
    localStorage.setItem('user', JSON.stringify(data));
    if (data.muss_passwort_aendern) window.location.href = 'passwort-aendern.html';
    else if (data.ist_admin) window.location.href = 'admin.html';
    else window.location.href = 'suche.html';
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function logout() {
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}

// ============================================
// PASSWORT ÄNDERN
// ============================================
async function passwortAendern() {
  const altesPasswort = document.getElementById('altesPasswort').value;
  const neuesPasswort = document.getElementById('neuesPasswort').value;
  const neuesPasswort2 = document.getElementById('neuesPasswort2').value;
  if (!altesPasswort || !neuesPasswort || !neuesPasswort2) { showMessage('Bitte alle Felder ausfüllen', 'error'); return; }
  if (neuesPasswort !== neuesPasswort2) { showMessage('Die neuen Passwörter stimmen nicht überein', 'error'); return; }
  if (neuesPasswort.length < 6) { showMessage('Passwort muss mindestens 6 Zeichen haben', 'error'); return; }
  try {
    const res = await fetch(`${API_URL}/api/passwort-aendern`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kuerzel: currentUser.kuerzel, altes_passwort: altesPasswort, neues_passwort: neuesPasswort })
    });
    const data = await res.json();
    if (!res.ok) { showMessage(data.error, 'error'); return; }
    showMessage('Passwort erfolgreich geändert!', 'success');
    currentUser.muss_passwort_aendern = false;
    localStorage.setItem('user', JSON.stringify(currentUser));
    window.location.href = currentUser.ist_admin ? 'admin.html' : 'suche.html';
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

// ============================================
// ADMIN: BENUTZER
// ============================================
async function createUser() {
  const vorname = document.getElementById('vornameInput').value.trim();
  const nachname = document.getElementById('nachnameInput').value.trim();
  const initialPasswort = document.getElementById('initialPasswortInput').value;
  if (!vorname || !nachname || !initialPasswort) { showMessage('Bitte alle Felder ausfüllen', 'error'); return; }
  if (initialPasswort.length < 6) { showMessage('Initialpasswort muss mindestens 6 Zeichen haben', 'error'); return; }
  try {
    const res = await fetch(`${API_URL}/api/benutzer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vorname, nachname, initialpasswort: initialPasswort })
    });
    const data = await res.json();
    if (!res.ok) { showMessage('Fehler: ' + data.error, 'error'); return; }
    document.getElementById('kuerzelOutput').textContent = `Benutzer erstellt! Kürzel: ${data.kuerzel}, Initialpasswort: ${initialPasswort}`;
    loadBenutzer();
    document.getElementById('vornameInput').value = '';
    document.getElementById('nachnameInput').value = '';
    document.getElementById('initialPasswortInput').value = 'ops2027';
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

async function loadBenutzer() {
  const benutzerList = document.getElementById('benutzerList');
  if (!benutzerList) return;
  try {
    const res = await fetch(`${API_URL}/api/benutzer`);
    const data = await res.json();
    benutzerList.innerHTML = '';
    data.forEach(b => {
      const li = document.createElement('li');
      li.textContent = `${b.vorname} ${b.nachname} - Kürzel: ${b.kuerzel} ${b.ist_admin ? '(Admin)' : ''} ${b.muss_passwort_aendern ? '(Passwort muss geändert werden)' : ''}`;
      benutzerList.appendChild(li);
    });
  } catch (err) { console.error('Fehler beim Laden der Benutzer:', err); }
}

async function loadAusgelieheneArtikel() {
  const liste = document.getElementById('ausgelieheneListe');
  if (!liste) return;
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const data = await res.json();
    liste.innerHTML = '';
    if (!Array.isArray(data) || data.length === 0) { liste.innerHTML = '<li>Keine Artikel ausgeliehen.</li>'; return; }
    data.forEach(a => {
      const li = document.createElement('li');
      li.innerHTML = `<span><strong>${a.artikel.name}</strong> - ${a.menge} Stück<br>Ausgeliehen von: <strong>${a.benutzer_name}</strong><br>Ausgeliehen am: ${new Date(a.ausgeliehen_am).toLocaleDateString()}</span>
        <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${a.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>`;
      liste.appendChild(li);
    });
  } catch (err) { console.error('Fehler beim Laden der ausgeliehenen Artikel:', err); }
}

// ============================================
// KATEGORIEN
// ============================================
async function loadKategorien() {
  const kategorienList = document.getElementById('kategorienList');
  const ueberkategorieSelect = document.getElementById('ueberkategorieSelect');
  const artikelKategorieSelect = document.getElementById('artikelKategorieSelect');
  const kategorieFilter = document.getElementById('kategorieFilter');
  try {
    const res = await fetch(`${API_URL}/api/kategorien`);
    const data = await res.json();
    if (!Array.isArray(data)) return;
    const ueberkategorien = data.filter(k => !k.ueberkategorie_id);
    const unterkategorien = data.filter(k => k.ueberkategorie_id);

    if (kategorienList) {
      kategorienList.innerHTML = '';
      ueberkategorien.forEach(ueber => {
        const li = document.createElement('li');
        li.style.fontWeight = 'bold';
        li.style.backgroundColor = '#f0f2f5';
        li.innerHTML = `<span>${ueber.name}</span>
          <button class="btn btn-loeschen" onclick="deleteKategorie(${ueber.id})"><i class="fa-solid fa-trash"></i> Löschen</button>`;
        kategorienList.appendChild(li);
        unterkategorien.filter(u => u.ueberkategorie_id === ueber.id).forEach(u => {
          const li2 = document.createElement('li');
          li2.style.marginLeft = '30px';
          li2.style.fontWeight = 'normal';
          li2.style.fontSize = '14px';
          li2.innerHTML = `<span>${u.name}</span>
            <button class="btn btn-loeschen" onclick="deleteKategorie(${u.id})"><i class="fa-solid fa-trash"></i> Löschen</button>`;
          kategorienList.appendChild(li2);
        });
      });
    }

    if (ueberkategorieSelect) {
      ueberkategorieSelect.innerHTML = '<option value="">Überkategorie (leer = Überkategorie)</option>';
      ueberkategorien.forEach(k => {
        const o = document.createElement('option');
        o.value = k.id; o.textContent = k.name;
        ueberkategorieSelect.appendChild(o);
      });
    }

    if (artikelKategorieSelect) {
      artikelKategorieSelect.innerHTML = '<option value="">Wähle Kategorie</option>';
      ueberkategorien.forEach(ueber => {
        const group = document.createElement('optgroup');
        group.label = ueber.name;
        const oU = document.createElement('option');
        oU.value = ueber.id; oU.textContent = ueber.name;
        group.appendChild(oU);
        unterkategorien.filter(u => u.ueberkategorie_id === ueber.id).forEach(u => {
          const o = document.createElement('option');
          o.value = u.id; o.textContent = `  ${u.name}`;
          group.appendChild(o);
        });
        artikelKategorieSelect.appendChild(group);
      });
    }

    if (kategorieFilter) {
      kategorieFilter.innerHTML = '<option value="">Alle Kategorien</option>';
      ueberkategorien.forEach(ueber => {
        const oU = document.createElement('option');
        oU.value = ueber.id; oU.textContent = ueber.name;
        oU.style.fontWeight = 'bold';
        oU.style.backgroundColor = '#f0f2f5';
        kategorieFilter.appendChild(oU);
        unterkategorien.filter(u => u.ueberkategorie_id === ueber.id).forEach(u => {
          const o = document.createElement('option');
          o.value = u.id; o.textContent = `  ${u.name}`;
          kategorieFilter.appendChild(o);
        });
      });
    }
  } catch (err) { console.error('Fehler beim Laden der Kategorien:', err); }
}

async function addKategorie() {
  const name = document.getElementById('kategorieName').value.trim();
  const ueberkategorie_id = document.getElementById('ueberkategorieSelect').value
    ? parseInt(document.getElementById('ueberkategorieSelect').value) : null;
  if (!name) { showMessage('Bitte einen Namen eingeben', 'error'); return; }
  try {
    const res = await fetch(`${API_URL}/api/kategorien`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, ueberkategorie_id })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Kategorie hinzugefügt!', 'success');
    loadKategorien();
    document.getElementById('kategorieName').value = '';
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

async function deleteKategorie(id) {
  if (!confirm('Löschung bestätigen? Möchtest du diese Kategorie wirklich löschen?')) return;
  try {
    const res = await fetch(`${API_URL}/api/kategorien/${id}`, { method: 'DELETE' });
    if (res.ok) { showMessage('Kategorie gelöscht!', 'success'); loadKategorien(); }
    else showMessage('Fehler beim Löschen', 'error');
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

// ============================================
// LAGERORTE
// ============================================
async function loadLagerorte() {
  const lagerorteList = document.getElementById('lagerorteList');
  const selectIds = ['lagerortSelect', 'editLagerortSelect', 'rueckgabeLagerortSelect',
    'boxLagerortSelect', 'editBoxLagerortSelect', 'boxRueckgabeLagerortSelect'];
  try {
    const res = await fetch(`${API_URL}/api/lagerorte`);
    const data = await res.json();
    if (!Array.isArray(data)) return;

    if (lagerorteList) {
      lagerorteList.innerHTML = '';
      data.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${item.code}</span>
          <button class="btn btn-loeschen" onclick="deleteLagerort(${item.id})"><i class="fa-solid fa-trash"></i> Löschen</button>`;
        lagerorteList.appendChild(li);
      });
    }

    selectIds.forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = '<option value="">Wähle Lagerplatz</option>';
      data.forEach(item => {
        const o = document.createElement('option');
        o.value = item.id; o.textContent = item.code;
        sel.appendChild(o);
      });
    });
  } catch (err) { console.error('Fehler beim Laden der Lagerorte:', err); }
}

async function deleteLagerort(id) {
  if (!confirm('Löschung bestätigen? Möchtest du diesen Lagerplatz wirklich löschen?')) return;
  try {
    const res = await fetch(`${API_URL}/api/lagerorte/${id}`, { method: 'DELETE' });
    if (res.ok) { showMessage('Lagerplatz gelöscht!', 'success'); loadLagerorte(); }
    else showMessage('Fehler beim Löschen', 'error');
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

// ============================================
// BOXEN
// ============================================
async function loadBoxen() {
  const boxenList = document.getElementById('boxenList');
  const artikelBoxSelect = document.getElementById('artikelBoxSelect');
  try {
    const res = await fetch(`${API_URL}/api/boxen`);
    const boxen = await res.json();
    const resA = await fetch(`${API_URL}/api/artikel`);
    const artikel = await resA.json();

    const counts = {};
    if (Array.isArray(artikel)) {
      artikel.forEach(a => { if (a.box_id) counts[a.box_id] = (counts[a.box_id] || 0) + 1; });
    }

    if (boxenList) {
      boxenList.innerHTML = '';
      if (!Array.isArray(boxen) || boxen.length === 0) {
        boxenList.innerHTML = '<li>Keine Boxen vorhanden.</li>';
      } else {
        boxen.forEach(box => {
          const li = document.createElement('li');
          li.setAttribute('data-box-id', box.id);
          const anzahl = counts[box.id] || 0;
          let status, buttons;
          if (box.ausgeliehen_von) {
            status = `<span style="color:#e74c3c;"><strong>Ausgeliehen von:</strong> ${box.ausgeliehen_von}</span>`;
            buttons = `<button class="btn btn-zurueckgeben" onclick="zurueckgebenBox(${box.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>`;
          } else {
            const lager = box.lagerorte ? box.lagerorte.code : 'kein Lagerplatz';
            status = `Lagerplatz: ${lager}`;
            buttons = `<button class="btn btn-bearbeiten" onclick="editBox(${box.id})"><i class="fa-solid fa-pen"></i> Bearbeiten</button>
              <button class="btn btn-ausleihen" onclick="ausleihenBox(${box.id})"><i class="fa-solid fa-arrow-right"></i> Ausleihen</button>`;
          }
          li.innerHTML = `<span><strong>${box.code}</strong> – ${anzahl} Artikel<br>${status}${box.details ? '<br>' + box.details : ''}</span>
            <div class="btn-group">${buttons}
            <button class="btn btn-loeschen" onclick="deleteBox(${box.id})"><i class="fa-solid fa-trash"></i> Löschen</button></div>`;
          boxenList.appendChild(li);
        });
      }
    }

    if (artikelBoxSelect) {
      artikelBoxSelect.innerHTML = '<option value="">Keine Box (direkt am Lagerplatz)</option>';
      if (Array.isArray(boxen)) {
        boxen.forEach(box => {
          const o = document.createElement('option');
          o.value = box.id; o.textContent = box.code;
          artikelBoxSelect.appendChild(o);
        });
      }
    }
  } catch (err) { console.error('Fehler beim Laden der Boxen:', err); }
}

// Box inline bearbeiten (unter der Box)
async function editBox(id) {
  const existing = document.querySelector('.inline-box-form');
  if (existing) existing.remove();

  const boxElement = document.querySelector(`[data-box-id="${id}"]`);
  if (!boxElement) return;

  try {
    const resBoxen = await fetch(`${API_URL}/api/boxen`);
    const boxen = await resBoxen.json();
    const box = boxen.find(b => b.id === id);
    if (!box) { showMessage('Box nicht gefunden', 'error'); return; }

    const resLagerorte = await fetch(`${API_URL}/api/lagerorte`);
    const lagerorte = await resLagerorte.json();

    const resArtikel = await fetch(`${API_URL}/api/artikel`);
    const artikel = await resArtikel.json();
    const artikelInBox = Array.isArray(artikel) ? artikel.filter(a => a.box_id === id) : [];

    const form = document.createElement('div');
    form.className = 'edit-form inline-box-form';
    form.innerHTML = `
      <h3>Box bearbeiten</h3>
      <div class="form-group">
        <input type="text" id="editBoxCode" value="${box.code}" placeholder="Box-Code" />
        <input type="text" id="editBoxDetails" value="${box.details || ''}" placeholder="Beschreibung (optional)" />
        <select id="editBoxLagerortSelect">
          <option value="">Wähle Lagerplatz</option>
          ${lagerorte.map(l => `<option value="${l.id}" ${l.id === box.lagerort_id ? 'selected' : ''}>${l.code}</option>`).join('')}
        </select>
        <button class="btn btn-speichern" onclick="saveBox(${id})"><i class="fa-solid fa-floppy-disk"></i> Speichern</button>
        <button class="btn btn-abbrechen" onclick="cancelInlineBoxForm()"><i class="fa-solid fa-xmark"></i> Abbrechen</button>
      </div>
      <h4>Artikel in dieser Box:</h4>
      <ul class="list">
        ${artikelInBox.length === 0
          ? '<li>Keine Artikel in dieser Box.</li>'
          : artikelInBox.map(a => `
              <li>
                <span><strong>${a.name}</strong>${a.kategorie !== 'verbrauch' ? ` - ${a.menge} Stück` : ''}</span>
                <button class="btn btn-loeschen" onclick="removeArtikelAusBox(${a.id}, ${id})"><i class="fa-solid fa-xmark"></i> Entfernen</button>
              </li>
            `).join('')
        }
      </ul>
    `;
    boxElement.appendChild(form);
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) { showMessage('Fehler beim Laden: ' + err.message, 'error'); }
}

async function saveBox(id) {
  const form = document.querySelector('.inline-box-form');
  const code = form.querySelector('#editBoxCode').value.trim();
  const details = form.querySelector('#editBoxDetails').value.trim();
  const lagerort_id = form.querySelector('#editBoxLagerortSelect').value
    ? parseInt(form.querySelector('#editBoxLagerortSelect').value) : null;

  if (!code) { showMessage('Box-Code erforderlich', 'error'); return; }

  try {
    const res = await fetch(`${API_URL}/api/boxen/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, lagerort_id, details })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Box aktualisiert!', 'success');
    cancelInlineBoxForm();
    loadBoxen();
    loadArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function cancelInlineBoxForm() {
  const existing = document.querySelector('.inline-box-form');
  if (existing) existing.remove();
}

// Artikel aus Box entfernen
async function removeArtikelAusBox(artikelId, boxId) {
  if (!confirm('Artikel aus der Box entfernen?')) return;
  try {
    const resBoxen = await fetch(`${API_URL}/api/boxen`);
    const boxen = await resBoxen.json();
    const box = boxen.find(b => b.id === boxId);

    const resArtikel = await fetch(`${API_URL}/api/artikel`);
    const artikel = await resArtikel.json();
    const a = artikel.find(x => x.id === artikelId);
    if (!a) { showMessage('Artikel nicht gefunden', 'error'); return; }

    const res = await fetch(`${API_URL}/api/artikel/${artikelId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: a.name,
        menge: a.menge,
        lagerort_id: box ? box.lagerort_id : null,
        keywords: a.keywords || '',
        kategorie: a.kategorie || 'gebrauch',
        details: a.details || '',
        kategorie_id: a.kategorie_id || null,
        box_id: null
      })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Artikel aus Box entfernt!', 'success');
    cancelInlineBoxForm();
    loadBoxen();
    loadArtikel();
    editBox(boxId); // Formular neu öffnen, damit die Liste aktualisiert ist
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

async function ausleihenBox(id) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { showMessage('Bitte einloggen', 'error'); return; }
  const benutzer_name = `${user.vorname} ${user.nachname}`;
  try {
    const res = await fetch(`${API_URL}/api/boxen/${id}/ausleihen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Box ausgeliehen!', 'success');
    loadBoxen();
    loadArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

async function zurueckgebenBox(id) {
  const form = document.getElementById('boxRueckgabeForm');
  document.getElementById('boxRueckgabeId').value = id;
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
}

async function confirmBoxRueckgabe() {
  const id = parseInt(document.getElementById('boxRueckgabeId').value);
  const lagerort_id = parseInt(document.getElementById('boxRueckgabeLagerortSelect').value);
  if (!lagerort_id) { showMessage('Bitte einen Lagerplatz wählen', 'error'); return; }
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { showMessage('Bitte einloggen', 'error'); return; }
  const benutzer_name = `${user.vorname} ${user.nachname}`;
  const ist_admin = user.ist_admin || false;
  try {
    const res = await fetch(`${API_URL}/api/boxen/${id}/zurueckgeben`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lagerort_id, benutzer_name, ist_admin })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Box zurückgegeben!', 'success');
    cancelBoxRueckgabe();
    loadBoxen();
    loadArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function cancelBoxRueckgabe() {
  const form = document.getElementById('boxRueckgabeForm');
  if (form) form.style.display = 'none';
}

async function deleteBox(id) {
  if (!confirm('Löschung bestätigen? Die Artikel in der Box werden entkoppelt.')) return;
  try {
    const res = await fetch(`${API_URL}/api/boxen/${id}`, { method: 'DELETE' });
    if (res.ok) { showMessage('Box gelöscht!', 'success'); loadBoxen(); loadArtikel(); }
    else showMessage('Fehler beim Löschen', 'error');
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}
// ============================================
// ARTIKEL ANZEIGEN
// ============================================
async function loadArtikel() {
  const artikelList = document.getElementById('artikelList');
  if (!artikelList) return;
  try {
    const res = await fetch(`${API_URL}/api/artikel`);
    const data = await res.json();
    artikelList.innerHTML = '';
    const verfuegbar = Array.isArray(data) ? data.filter(i => i.menge > 0) : [];

    verfuegbar.forEach(item => {
      const li = document.createElement('li');
      li.setAttribute('data-artikel-id', item.id);

      const kategorieHtml = item.kategorie === 'verbrauch'
        ? '<span style="color:#ff9800;"><strong>Verbrauchsgut</strong></span>'
        : '<span style="color:#3498db;"><strong>Gebrauchsgut</strong></span>';
      const artikelKategorieHtml = item.kategorien ? `<br>Kategorie: ${item.kategorien.name}` : '';
      const mengeHtml = item.kategorie === 'verbrauch' ? '' : ` - ${item.menge} Stück`;
      const lagerHtml = getArtikelLagerInfo(item);

      const boxAusgeliehen = item.boxen && item.boxen.ausgeliehen_von;
      const statusHtml = boxAusgeliehen
        ? '<span style="color:#e74c3c;"><strong>In Benutzung (Box ausgeliehen)</strong></span>'
        : '<span style="color:#28a745;"><strong>Verfügbar</strong></span>';

      const keywordsHtml = item.keywords ? `<br>Keywords: ${item.keywords}` : '';
      const detailsHtml = item.details ? `<br><span class="details-text" style="display:none;">${item.details}</span>` : '';

      const bearbeiten = `<button class="btn btn-bearbeiten" onclick="editArtikel(${item.id})"><i class="fa-solid fa-pen"></i> Bearbeiten</button>`;
      const loeschen = `<button class="btn btn-loeschen" onclick="deleteArtikel(${item.id})"><i class="fa-solid fa-trash"></i> Löschen</button>`;
      const detailsBtn = item.details ? `<button class="btn btn-details" onclick="toggleDetails(this)"><i class="fa-solid fa-info"></i> Details</button>` : '';

      let buttonsHtml;
      if (item.kategorie === 'verbrauch' || item.box_id) {
        buttonsHtml = bearbeiten + loeschen + detailsBtn;
      } else {
        buttonsHtml = bearbeiten + loeschen +
          `<button class="btn btn-ausleihen" onclick="ausleihen(${item.id})"><i class="fa-solid fa-arrow-right"></i> Ausleihen</button>` +
          detailsBtn;
      }

      li.innerHTML = `
        <span>
          <strong>${item.name}</strong>${mengeHtml}<br>
          ${kategorieHtml}${artikelKategorieHtml}<br>
          ${lagerHtml}<br>
          Eingelagert von: ${item.eingelagert_von || 'Unbekannt'}<br>
          ${statusHtml}
          ${keywordsHtml}
          ${detailsHtml}
        </span>
        <div class="btn-group">${buttonsHtml}</div>
      `;
      artikelList.appendChild(li);
    });

    // Ausgeliehene Artikel (Einzelausleihen)
    const resA = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihenData = await resA.json();
    if (Array.isArray(ausleihenData)) {
      ausleihenData.forEach(a => {
        const li = document.createElement('li');
        li.setAttribute('data-artikel-id', a.artikel_id);
        li.style.backgroundColor = '#fff3cd';
        li.style.borderColor = '#ffc107';
        li.innerHTML = `
          <span>
            <strong>${a.artikel.name}</strong> - ${a.menge} Stück<br>
            <span style="color:#e74c3c;"><strong>In Benutzung von:</strong> ${a.benutzer_name}</span>
          </span>
          <div class="btn-group">
            <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${a.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>
          </div>
        `;
        artikelList.appendChild(li);
      });
    }
  } catch (err) { console.error('Fehler beim Laden der Artikel:', err); }
}

// ============================================
// SUCHE
// ============================================
async function searchArtikel() {
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const kategorieFilter = document.getElementById('kategorieFilter');
  if (!searchInput || !searchResults) return;

  const query = searchInput.value.trim();
  const kategorie_id = kategorieFilter ? kategorieFilter.value : '';
  if (!query && !kategorie_id) {
    searchResults.innerHTML = '<p>Bitte gib einen Suchbegriff ein oder wähle eine Kategorie.</p>';
    return;
  }

  try {
    let url = `${API_URL}/api/artikel/search?query=${encodeURIComponent(query)}`;
    if (kategorie_id) url += `&kategorie_id=${kategorie_id}`;
    const resArtikel = await fetch(url);
    const artikelData = await resArtikel.json();
    if (!Array.isArray(artikelData)) {
      searchResults.innerHTML = `<p>Fehler: ${artikelData.error || 'Unbekannter Fehler'}</p>`;
      return;
    }

    const resAusleihen = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihenData = await resAusleihen.json();
    const gefilterteAusleihen = Array.isArray(ausleihenData)
      ? ausleihenData.filter(a => a.artikel && a.artikel.name.toLowerCase().includes(query.toLowerCase()))
      : [];

    let html = '';

    artikelData.filter(item => item.menge > 0).forEach(item => {
      const kategorieHtml = item.kategorie === 'verbrauch'
        ? '<span style="color:#ff9800;"><strong>Verbrauchsgut</strong></span>'
        : '<span style="color:#3498db;"><strong>Gebrauchsgut</strong></span>';
      const artikelKategorieHtml = item.kategorien ? `<br>Kategorie: ${item.kategorien.name}` : '';
      const mengeHtml = item.kategorie === 'verbrauch' ? '' : ` - ${item.menge} Stück`;
      const lagerHtml = getArtikelLagerInfo(item);

      const boxAusgeliehen = item.boxen && item.boxen.ausgeliehen_von;
      const statusHtml = boxAusgeliehen
        ? '<span style="color:#e74c3c;"><strong>In Benutzung (Box ausgeliehen)</strong></span>'
        : '<span style="color:#28a745;"><strong>Verfügbar</strong></span>';

      const detailsHtml = item.details ? `
        <div class="details-toggle" onclick="toggleSearchDetails(this)">
          <i class="fa-solid fa-chevron-down"></i> Details anzeigen
        </div>
        <div class="details-content" style="display:none;">${item.details}</div>
      ` : '';

      let buttonsHtml = '';
      if (item.kategorie !== 'verbrauch' && !item.box_id) {
        buttonsHtml = `<button class="btn btn-ausleihen" onclick="ausleihen(${item.id})"><i class="fa-solid fa-arrow-right"></i> Ausleihen</button>`;
      }

      html += `
        <div class="result-item" data-artikel-id="${item.id}">
          <strong>${item.name}</strong>${mengeHtml}<br>
          ${kategorieHtml}${artikelKategorieHtml}<br>
          ${lagerHtml}<br>
          ${statusHtml}<br>
          ${detailsHtml}
          <div class="btn-group">${buttonsHtml}</div>
        </div>
      `;
    });

    gefilterteAusleihen.forEach(a => {
      const user = JSON.parse(localStorage.getItem('user'));
      const ist_meine = user && `${user.vorname} ${user.nachname}` === a.benutzer_name;
      const ist_admin = user && user.ist_admin;
      html += `
        <div class="result-item" style="background-color:#fff3cd; border-color:#ffc107;" data-artikel-id="${a.artikel_id}">
          <strong>${a.artikel.name}</strong> - ${a.menge} Stück<br>
          <span style="color:#e74c3c;"><strong>In Benutzung von:</strong> ${a.benutzer_name}</span><br>
          <div class="btn-group">
            ${(ist_meine || ist_admin) ? `<button class="btn btn-zurueckgeben" onclick="zurueckgeben(${a.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>` : ''}
          </div>
        </div>
      `;
    });

    searchResults.innerHTML = html === '' ? '<p>Keine Artikel gefunden.</p>' : html;
  } catch (err) {
    searchResults.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

function toggleSearchDetails(element) {
  const content = element.nextElementSibling;
  const icon = element.querySelector('i');
  if (content.style.display === 'none') {
    content.style.display = 'block';
    icon.classList.remove('fa-chevron-down');
    icon.classList.add('fa-chevron-up');
    element.innerHTML = '<i class="fa-solid fa-chevron-up"></i> Details ausblenden';
  } else {
    content.style.display = 'none';
    icon.classList.remove('fa-chevron-up');
    icon.classList.add('fa-chevron-down');
    element.innerHTML = '<i class="fa-solid fa-chevron-down"></i> Details anzeigen';
  }
}

// ============================================
// LAGERPLATZ-SUCHE
// ============================================
async function searchLagerplatz() {
  const input = document.getElementById('lagerplatzInput');
  const results = document.getElementById('lagerplatzResults');
  if (!input || !results) return;

  const code = input.value.trim();
  if (!code) {
    results.innerHTML = '<p>Bitte einen Lagerplatz-Code eingeben (z.B. K03-01-00).</p>';
    return;
  }

  try {
    const res = await fetch(`${API_URL}/api/lagerplatz/suche?code=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      results.innerHTML = '<p>Keine Artikel auf diesem Lagerplatz gefunden.</p>';
      return;
    }

    results.innerHTML = data.map(item => {
      const lagerHtml = getArtikelLagerInfo(item);
      const statusHtml = item.ausgeliehen_von
        ? `<span style="color:#e74c3c;"><strong>In Benutzung von:</strong> ${item.ausgeliehen_von}</span>`
        : '<span style="color:#28a745;"><strong>Verfügbar</strong></span>';

      let buttons = '';
      if (item.kategorie !== 'verbrauch' && !item.box_id) {
        buttons = item.ausgeliehen_von
          ? `<button class="btn btn-zurueckgeben" onclick="zurueckgeben(${item.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>`
          : `<button class="btn btn-ausleihen" onclick="ausleihen(${item.id})"><i class="fa-solid fa-arrow-right"></i> Ausleihen</button>`;
      }

      return `
        <div class="result-item">
          <strong>${item.name}</strong> - ${item.menge} Stück<br>
          ${lagerHtml}<br>
          ${statusHtml}<br>
          <div class="btn-group">${buttons}</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    results.innerHTML = `<p>Fehler: ${err.message}</p>`;
  }
}

// ============================================
// ARTIKEL AUSLEIHEN / ZURÜCKGEBEN
// ============================================
async function ausleihen(id) {
  const form = document.getElementById('ausleiheForm');
  document.getElementById('ausleiheArtikelId').value = id;
  document.getElementById('ausleiheMenge').value = 1;
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
}

async function confirmAusleihe() {
  const artikel_id = parseInt(document.getElementById('ausleiheArtikelId').value);
  const menge = parseInt(document.getElementById('ausleiheMenge').value) || 1;
  if (menge < 1) { showMessage('Bitte eine gültige Menge eingeben', 'error'); return; }
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { showMessage('Bitte einloggen', 'error'); return; }
  const benutzer_name = `${user.vorname} ${user.nachname}`;
  try {
    const res = await fetch(`${API_URL}/api/ausleihen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artikel_id, benutzer_name, menge })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Artikel ausgeliehen!', 'success');
    cancelAusleihe();
    loadArtikel();
    searchArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function cancelAusleihe() {
  const form = document.getElementById('ausleiheForm');
  if (form) form.style.display = 'none';
}

async function zurueckgeben(id) {
  const form = document.getElementById('rueckgabeForm');
  document.getElementById('rueckgabeArtikelId').value = id;
  document.getElementById('rueckgabeMenge').value = 1;
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/aktiv`);
    const ausleihen = await res.json();
    const ausleihe = ausleihen.find(item => item.id === id);
    if (!ausleihe) { showMessage('Ausleihe nicht gefunden!', 'error'); return; }
    const lagerorteRes = await fetch(`${API_URL}/api/lagerorte`);
    const lagerorte = await lagerorteRes.json();
    const sel = document.getElementById('rueckgabeLagerortSelect');
    sel.innerHTML = '<option value="">Wähle Lagerplatz</option>';
    lagerorte.forEach(l => {
      const o = document.createElement('option');
      o.value = l.id; o.textContent = l.code;
      if (ausleihe.lagerort_id === l.id) o.selected = true;
      sel.appendChild(o);
    });
  } catch (err) { showMessage('Fehler beim Laden: ' + err.message, 'error'); return; }
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
}

async function confirmRueckgabe() {
  const id = parseInt(document.getElementById('rueckgabeArtikelId').value);
  const menge = parseInt(document.getElementById('rueckgabeMenge').value) || 1;
  const lagerort_id = parseInt(document.getElementById('rueckgabeLagerortSelect').value);
  if (!lagerort_id) { showMessage('Bitte einen Lagerplatz wählen', 'error'); return; }
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { showMessage('Bitte einloggen', 'error'); return; }
  const benutzer_name = `${user.vorname} ${user.nachname}`;
  const ist_admin = user.ist_admin || false;
  try {
    const res = await fetch(`${API_URL}/api/ausleihen/${id}/zurueckgeben`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ benutzer_name, lagerort_id, ist_admin })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Artikel zurückgegeben!', 'success');
    cancelRueckgabe();
    loadArtikel();
    loadProfil();
    searchArtikel();
    loadAusgelieheneArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function cancelRueckgabe() {
  const form = document.getElementById('rueckgabeForm');
  if (form) form.style.display = 'none';
}

// ============================================
// PROFIL
// ============================================
async function loadProfil() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) { window.location.href = 'login.html'; return; }
  const profilInfo = document.getElementById('profilInfo');
  const meineArtikelList = document.getElementById('meineArtikelList');
  if (profilInfo) profilInfo.textContent = `Angemeldet als: ${user.vorname} ${user.nachname} (Kürzel: ${user.kuerzel})`;
  if (meineArtikelList) {
    try {
      const name = `${user.vorname} ${user.nachname}`;
      const res = await fetch(`${API_URL}/api/ausleihen/benutzer?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      meineArtikelList.innerHTML = '';
      if (!Array.isArray(data) || data.length === 0) {
        meineArtikelList.innerHTML = '<li>Keine Artikel ausgeliehen.</li>';
        return;
      }
      data.forEach(a => {
        const li = document.createElement('li');
        li.innerHTML = `<span><strong>${a.artikel.name}</strong> - ${a.menge} Stück<br>Ausgeliehen am: ${new Date(a.ausgeliehen_am).toLocaleDateString()}</span>
          <button class="btn btn-zurueckgeben" onclick="zurueckgeben(${a.id})"><i class="fa-solid fa-arrow-left"></i> Zurückgeben</button>`;
        meineArtikelList.appendChild(li);
      });
    } catch (err) { console.error('Fehler beim Laden der ausgeliehenen Artikel:', err); }
  }
}

// ============================================
// ARTIKEL BEARBEITEN (INLINE)
// ============================================
async function editArtikel(id) {
  const existing = document.querySelector('.inline-form');
  if (existing) existing.remove();
  const artikelElement = document.querySelector(`[data-artikel-id="${id}"]`);
  if (!artikelElement) return;

  try {
    const res = await fetch(`${API_URL}/api/artikel`);
    const data = await res.json();
    const artikel = data.find(item => item.id === id);
    if (!artikel) { showMessage('Artikel nicht gefunden!', 'error'); return; }

    const lagerorteRes = await fetch(`${API_URL}/api/lagerorte`);
    const lagerorte = await lagerorteRes.json();
    const boxenRes = await fetch(`${API_URL}/api/boxen`);
    const boxen = await boxenRes.json();
    const kategorienRes = await fetch(`${API_URL}/api/kategorien`);
    const kategorien = await kategorienRes.json();

    const form = document.createElement('div');
    form.className = 'edit-form inline-form';
    form.innerHTML = `
      <h3>Artikel bearbeiten</h3>
      <div class="form-group">
        <input type="text" id="editArtikelName" value="${artikel.name}" placeholder="Artikelname" />
        <input type="text" id="editArtikelKeywords" value="${artikel.keywords || ''}" placeholder="Keywords" />
        <input type="number" id="editArtikelMenge" value="${artikel.menge}" min="1" />
        <select id="editLagerortSelect">
          <option value="">Wähle Lagerplatz</option>
          ${lagerorte.map(l => `<option value="${l.id}" ${l.id === artikel.lagerort_id ? 'selected' : ''}>${l.code}</option>`).join('')}
        </select>
        <select id="editArtikelBoxSelect">
          <option value="">Keine Box (direkt am Lagerplatz)</option>
          ${boxen.map(b => `<option value="${b.id}" ${b.id === artikel.box_id ? 'selected' : ''}>${b.code}</option>`).join('')}
        </select>
        <select id="editArtikelKategorieSelect">
          <option value="">Wähle Kategorie</option>
          ${kategorien.map(k => `<option value="${k.id}" ${k.id === artikel.kategorie_id ? 'selected' : ''}>${k.ueberkategorie_id ? '  ' + k.name : k.name}</option>`).join('')}
        </select>
        <select id="editArtikelKategorie">
          <option value="gebrauch" ${artikel.kategorie === 'gebrauch' ? 'selected' : ''}>Gebrauchsgut</option>
          <option value="verbrauch" ${artikel.kategorie === 'verbrauch' ? 'selected' : ''}>Verbrauchsgut</option>
        </select>
        <input type="text" id="editArtikelDetails" value="${artikel.details || ''}" placeholder="Details (optional)" />
        <button class="btn btn-speichern" onclick="saveEdit(${id})"><i class="fa-solid fa-floppy-disk"></i> Speichern</button>
        <button class="btn btn-abbrechen" onclick="cancelInlineForm()"><i class="fa-solid fa-xmark"></i> Abbrechen</button>
      </div>
    `;
    artikelElement.appendChild(form);
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) { showMessage('Fehler beim Laden: ' + err.message, 'error'); }
}

async function saveEdit(id) {
  const form = document.querySelector('.inline-form');
  const name = form.querySelector('#editArtikelName').value.trim();
  const keywords = form.querySelector('#editArtikelKeywords').value.trim();
  const menge = parseInt(form.querySelector('#editArtikelMenge').value) || 1;
  const lagerort_id = form.querySelector('#editLagerortSelect').value
    ? parseInt(form.querySelector('#editLagerortSelect').value) : null;
  const box_id = form.querySelector('#editArtikelBoxSelect').value
    ? parseInt(form.querySelector('#editArtikelBoxSelect').value) : null;
  const kategorie_id = form.querySelector('#editArtikelKategorieSelect').value
    ? parseInt(form.querySelector('#editArtikelKategorieSelect').value) : null;
  const kategorie = form.querySelector('#editArtikelKategorie').value;
  const details = form.querySelector('#editArtikelDetails').value.trim();

  if (!name) { showMessage('Bitte Artikelname ausfüllen', 'error'); return; }
  if (!lagerort_id && !box_id) { showMessage('Bitte Lagerplatz oder Box wählen', 'error'); return; }

  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, menge, lagerort_id, keywords, kategorie, details, kategorie_id, box_id })
    });
    if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
    showMessage('Artikel aktualisiert!', 'success');
    cancelInlineForm();
    loadArtikel();
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

function cancelInlineForm() {
  const existing = document.querySelector('.inline-form');
  if (existing) existing.remove();
}

async function deleteArtikel(id) {
  if (!confirm('Löschung bestätigen? Möchtest du diesen Artikel wirklich löschen?')) return;
  try {
    const res = await fetch(`${API_URL}/api/artikel/${id}`, { method: 'DELETE' });
    if (res.ok) { showMessage('Artikel gelöscht!', 'success'); loadArtikel(); }
    else showMessage('Fehler beim Löschen', 'error');
  } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
}

// ============================================
// TOGGLE & NACHRICHTEN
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

function toggleDetails(button) {
  const li = button.closest('li');
  const detailsText = li.querySelector('.details-text');
  if (detailsText) {
    if (detailsText.style.display === 'none') {
      detailsText.style.display = 'block';
      button.innerHTML = '<i class="fa-solid fa-info"></i> Details ausblenden';
    } else {
      detailsText.style.display = 'none';
      button.innerHTML = '<i class="fa-solid fa-info"></i> Details';
    }
  }
}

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
  checkAccess();
  const adminPage = document.getElementById('adminPage');
  if (adminPage) { checkAdminAccess(); loadAusgelieheneArtikel(); }

  const profilPage = document.getElementById('profilPage');
  if (profilPage) loadProfil();

  checkLoginStatus();

  const navAdmin = document.getElementById('navAdmin');
  if (navAdmin && currentUser && currentUser.ist_admin) navAdmin.style.display = 'flex';

  const loginForm = document.getElementById('loginForm');
  if (loginForm) loginForm.addEventListener('submit', (e) => { e.preventDefault(); login(); });

  const passwortForm = document.getElementById('passwortForm');
  if (passwortForm) passwortForm.addEventListener('submit', (e) => { e.preventDefault(); passwortAendern(); });

  // Suche
  const searchBtn = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  if (searchBtn) searchBtn.addEventListener('click', searchArtikel);
  if (searchInput) searchInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') searchArtikel(); });
  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchInput.focus();
      const r = document.getElementById('searchResults');
      if (r) r.innerHTML = '';
    });
  }

  // Lagerplatz-Suche
  const lagerplatzSearchBtn = document.getElementById('lagerplatzSearchBtn');
  const lagerplatzInput = document.getElementById('lagerplatzInput');
  if (lagerplatzSearchBtn) lagerplatzSearchBtn.addEventListener('click', searchLagerplatz);
  if (lagerplatzInput) lagerplatzInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') searchLagerplatz(); });

  // Verwaltung
  const addKategorieBtn = document.getElementById('addKategorieBtn');
  if (addKategorieBtn) addKategorieBtn.addEventListener('click', addKategorie);

  const addLagerortBtn = document.getElementById('addLagerortBtn');
  if (addLagerortBtn) {
    addLagerortBtn.addEventListener('click', async () => {
      const code = document.getElementById('lagerortCode').value.trim();
      if (!code) { showMessage('Bitte einen Lagerplatz-Code eingeben', 'error'); return; }
      try {
        const res = await fetch(`${API_URL}/api/lagerorte`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
        if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
        showMessage('Lagerplatz hinzugefügt!', 'success');
        loadLagerorte();
        document.getElementById('lagerortCode').value = '';
      } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
    });
  }

  const addBoxBtn = document.getElementById('addBoxBtn');
  if (addBoxBtn) {
    addBoxBtn.addEventListener('click', async () => {
      const code = document.getElementById('boxCode').value.trim();
      const lagerort_id = document.getElementById('boxLagerortSelect').value
        ? parseInt(document.getElementById('boxLagerortSelect').value) : null;
      const details = document.getElementById('boxDetails').value.trim();
      if (!code) { showMessage('Bitte einen Box-Code eingeben', 'error'); return; }
      try {
        const res = await fetch(`${API_URL}/api/boxen`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, lagerort_id, details })
        });
        if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
        showMessage('Box hinzugefügt!', 'success');
        loadBoxen();
        document.getElementById('boxCode').value = '';
        document.getElementById('boxDetails').value = '';
      } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
    });
  }

  const saveBoxBtn = document.getElementById('saveBoxBtn');
  if (saveBoxBtn) saveBoxBtn.addEventListener('click', saveBox);
  const cancelBoxBtn = document.getElementById('cancelBoxBtn');
  if (cancelBoxBtn) cancelBoxBtn.addEventListener('click', cancelBox);
  const confirmBoxRueckgabeBtn = document.getElementById('confirmBoxRueckgabeBtn');
  if (confirmBoxRueckgabeBtn) confirmBoxRueckgabeBtn.addEventListener('click', confirmBoxRueckgabe);
  const cancelBoxRueckgabeBtn = document.getElementById('cancelBoxRueckgabeBtn');
  if (cancelBoxRueckgabeBtn) cancelBoxRueckgabeBtn.addEventListener('click', cancelBoxRueckgabe);

  const addArtikelBtn = document.getElementById('addArtikelBtn');
  if (addArtikelBtn) {
    addArtikelBtn.addEventListener('click', async () => {
      const name = document.getElementById('artikelName').value.trim();
      const keywords = document.getElementById('artikelKeywords').value.trim();
      const menge = parseInt(document.getElementById('artikelMenge').value) || 1;
      const lagerort_id = document.getElementById('lagerortSelect').value
        ? parseInt(document.getElementById('lagerortSelect').value) : null;
      const box_id = document.getElementById('artikelBoxSelect').value
        ? parseInt(document.getElementById('artikelBoxSelect').value) : null;
      const kategorie = document.getElementById('artikelKategorie').value;
      const details = document.getElementById('artikelDetails').value.trim();
      const kategorie_id = document.getElementById('artikelKategorieSelect').value
        ? parseInt(document.getElementById('artikelKategorieSelect').value) : null;

      if (!name) { showMessage('Bitte Artikelname eingeben', 'error'); return; }
      if (!lagerort_id && !box_id) { showMessage('Bitte Lagerplatz oder Box wählen', 'error'); return; }

      try {
        const res = await fetch(`${API_URL}/api/artikel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, menge, lagerort_id, keywords, kategorie, details, kategorie_id, box_id })
        });
        if (!res.ok) { const d = await res.json(); showMessage('Fehler: ' + d.error, 'error'); return; }
        showMessage('Artikel hinzugefügt!', 'success');
        loadArtikel();
        document.getElementById('artikelName').value = '';
        document.getElementById('artikelKeywords').value = '';
        document.getElementById('artikelMenge').value = '1';
        document.getElementById('artikelDetails').value = '';
      } catch (err) { showMessage('Fehler: ' + err.message, 'error'); }
    });
  }

  const confirmAusleiheBtn = document.getElementById('confirmAusleiheBtn');
  if (confirmAusleiheBtn) confirmAusleiheBtn.addEventListener('click', confirmAusleihe);
  const cancelAusleiheBtn = document.getElementById('cancelAusleiheBtn');
  if (cancelAusleiheBtn) cancelAusleiheBtn.addEventListener('click', cancelAusleihe);
  const confirmRueckgabeBtn = document.getElementById('confirmRueckgabeBtn');
  if (confirmRueckgabeBtn) confirmRueckgabeBtn.addEventListener('click', confirmRueckgabe);
  const cancelRueckgabeBtn = document.getElementById('cancelRueckgabeBtn');
  if (cancelRueckgabeBtn) cancelRueckgabeBtn.addEventListener('click', cancelRueckgabe);

  const createUserBtn = document.getElementById('createUserBtn');
  if (createUserBtn) { createUserBtn.addEventListener('click', createUser); loadBenutzer(); }

  // Initial laden
  loadKategorien();
  loadLagerorte();
  loadBoxen();
  loadArtikel();
});