const app = document.querySelector("#app");
const SESSION_KEY = "fraudshield_session";
const TRANSACTIONS_KEY = "fraudshield_transactions";
const CLIENTS_KEY = "fraudshield_clients";
const ADMINS_KEY = "fraudshield_admins";
const TRANSFERS_KEY = "fraudshield_transfers";
const BENEFICIARIES_KEY = "fraudshield_beneficiaries";

/* ─── Demo data ──────────────────────────────────────────────── */
const defaultAdmin = { email:"admin@fraudshield.ma", password:"admin123", name:"Youssef Bennani", role:"admin", createdAt:"2025-01-15T09:00:00" };

const demoClients = [
  { email:"client@fraudshield.ma", password:"client123", name:"Awa Diop", id:1023, account:"MA64 0011 8510 3200", accountRaw:851032, balance:128500, cardsCount:2 },
  { email:"fatou@fraudshield.ma", password:"fatou123", name:"Fatou Sarr", id:782, account:"MA64 0089 2341 0210", accountRaw:923410, balance:95000, cardsCount:1 },
  { email:"ibrahima@fraudshield.ma", password:"ibrahima123", name:"Ibrahima Ndiaye", id:543, account:"MA64 0008 5453 0000", accountRaw:854530, balance:42300, cardsCount:1 },
];

const formatter = new Intl.NumberFormat("fr-MA", { style:"currency", currency:"MAD", minimumFractionDigits:2, maximumFractionDigits:2 });
const typeOptions = ["Paiement en ligne", "Paiement électronique", "ATM"];
const statusOptions = ["Validé", "Echoué", "En attente"];
const locationOptions = ["Casablanca","Rabat","Marrakech","Fès","Tanger","Agadir","Meknès","Oujda","Kénitra","Tétouan","El Jadida","Safi","Mohammedia","Béni Mellal"];

/* ══════════════════════════════════════════════════════════════ */
function route() {
  const path = window.location.pathname;
  const session = getSession();
  if (path === "/" || path === "/ui") { navigate("/client/login", true); return; }
  if (path === "/client/login") { renderClientLogin(); return; }
  if (path === "/client/register") { renderClientRegister(); return; }
  if (path === "/admin/login") { renderAdminLogin(); return; }
  if (path === "/client") {
    if (!session || session.role !== "client") { navigate("/client/login", true); return; }
    renderClient(session);
    return;
  }
  if (path.startsWith("/admin")) {
    if (!session || session.role !== "admin") { navigate("/admin/login", true); return; }
    const tab = path === "/admin/alerts" ? "alerts" : path === "/admin/add-admin" ? "add-admin" : "dashboard";
    renderAdmin(session, tab);
    return;
  }
  navigate("/client/login", true);
}

function navigate(path, replace = false) {
  if (replace) window.history.replaceState({}, "", path);
  else window.history.pushState({}, "", path);
  route();
}

/* ══════════════════════════════════════════════════════════════ */
// Session par onglet (sessionStorage) → plusieurs utilisateurs connectés simultanément.
// Les données métier restent dans localStorage (partagées entre tous les onglets/utilisateurs).
function getSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; } }
function setSession(s) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
function signOut() { const role = getSession()?.role || "client"; sessionStorage.removeItem(SESSION_KEY); navigate(role === "admin" ? "/admin/login" : "/client/login"); }

function getTransactions() { try { return JSON.parse(localStorage.getItem(TRANSACTIONS_KEY)) || seedTransactions(); } catch { return seedTransactions(); } }
function saveTransactions(t) { localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(t)); }

function getClients() {
  try { const s = JSON.parse(localStorage.getItem(CLIENTS_KEY)); if (Array.isArray(s) && s.length) return s; } catch {}
  const list = demoClients;
  saveClients(list);
  return list;
}
function saveClients(c) { localStorage.setItem(CLIENTS_KEY, JSON.stringify(c)); }

function getTransfers() { try { return JSON.parse(localStorage.getItem(TRANSFERS_KEY)) || []; } catch { return []; } }
function saveTransfers(t) { localStorage.setItem(TRANSFERS_KEY, JSON.stringify(t)); }

function getAllBeneficiaries() { try { return JSON.parse(localStorage.getItem(BENEFICIARIES_KEY)) || {}; } catch { return {}; } }
function getBeneficiaries(clientId) { return getAllBeneficiaries()[clientId] || []; }
function saveBeneficiaries(clientId, list) { const all = getAllBeneficiaries(); all[clientId] = list; localStorage.setItem(BENEFICIARIES_KEY, JSON.stringify(all)); }

function getAdmins() {
  try { const s = JSON.parse(localStorage.getItem(ADMINS_KEY)); if (Array.isArray(s) && s.length) return s; } catch {}
  const list = [defaultAdmin];
  saveAdmins(list);
  return list;
}
function saveAdmins(a) { localStorage.setItem(ADMINS_KEY, JSON.stringify(a)); }

function seedTransactions() {
  const data = [
    { id:"TX-2401", createdAt:"2026-06-05T08:24:00", clientName:"Awa Diop", clientId:1023, accountRaw:851032, amount:4500, location:"Casablanca", type:"Paiement en ligne", status:"Echoué", probability:0.78, isFraud:true, aiResponse:"Fraude suspectée", operationStatus:"En attente admin", reviewStatus:"Alerte fraude", alertRead:false },
    { id:"TX-2398", createdAt:"2026-06-05T07:42:00", clientName:"Ibrahima Ndiaye", clientId:543, accountRaw:85453, amount:1800, location:"Rabat", type:"ATM", status:"Echoué", probability:0.62, isFraud:true, aiResponse:"Fraude suspectée", operationStatus:"En attente admin", reviewStatus:"Alerte fraude", alertRead:false },
    { id:"TX-2391", createdAt:"2026-06-04T18:10:00", clientName:"Awa Diop", clientId:1023, accountRaw:851032, amount:1250, location:"Marrakech", type:"Paiement électronique", status:"Validé", probability:0.13, isFraud:false, aiResponse:"Transaction normale", operationStatus:"Traité", reviewStatus:"Traité", alertRead:true },
  ];
  saveTransactions(data);
  return data;
}

/* ══════════════════════════════════════════════════════════════ */
function formatDate(v) { return new Date(v).toLocaleString("fr-FR", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" }); }
function formatDateShort(v) { return new Date(v).toLocaleString("fr-FR", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" }); }
function statusClass(s="") {
  if (s.includes("Bloquée") || s.includes("Bloquee")) return "blocked";
  if (s.includes("attente")) return "pending";
  if (s === "Traité" || s.includes("Autoris") || s.includes("Approuv") || s.includes("Validée")) return "safe";
  return "neutral";
}
function riskClass(p) { return p >= 0.7 ? "risky" : p >= 0.4 ? "pending" : "safe"; }
function txTypeIcon(type) {
  if (type?.includes("ATM")) return "🏧";
  if (type?.includes("ligne")) return "🛒";
  if (type?.includes("électron")) return "📱";
  return "💳";
}

function setDefaultDate() {
  const input = document.querySelector('[name="date"]');
  if (!input) return;
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  input.value = now.toISOString().slice(0, 16);
}
function toApiDate(v) { return `${v.replace("T"," ")}:00`; }

/* ══════════════════════════════════════════════════════════════ AUTH ══════════════════════════════════════════════════════════════ */
function renderClientLogin() {
  app.innerHTML = `<div class="auth-page"><div class="auth-left"><div class="auth-brand"><div class="auth-logo">FS</div><span>FraudShield Bank</span></div><div class="auth-hero"><h1>Bienvenue sur votre<br>espace bancaire</h1><p>Gérez vos transactions en toute sécurité grâce à notre système de détection de fraude en temps réel.</p><div class="auth-features"><div class="auth-feature"><span class="feat-icon">🔒</span><div><strong>Sécurité maximale</strong><span>Chiffrement SSL 256 bits</span></div></div><div class="auth-feature"><span class="feat-icon">🤖</span><div><strong>IA Anti-fraude</strong><span>Détection en temps réel</span></div></div><div class="auth-feature"><span class="feat-icon">📊</span><div><strong>Suivi complet</strong><span>Historique détaillé</span></div></div></div></div></div><div class="auth-right"><div class="auth-card"><div class="auth-card-header"><div class="auth-logo sm">FS</div><div><h2>Connexion</h2><p>Espace client sécurisé</p></div></div><div class="auth-demo-hint"><span>🔑</span><span>Démo : <strong>client@fraudshield.ma</strong> / <strong>client123</strong></span></div><form id="loginForm"><div class="field"><label>Adresse e-mail</label><input name="email" type="email" value="client@fraudshield.ma" placeholder="vous@exemple.ma" required></div><div class="field"><label>Mot de passe</label><input name="password" type="password" value="client123" placeholder="••••••••" required></div><p class="form-error" id="loginError" hidden>Identifiants incorrects.</p><button class="btn-primary full" type="submit">Se connecter</button></form><div class="auth-divider"><span>ou</span></div><p class="auth-switch">Nouveau client ? <button class="link-btn" data-link="/client/register">Ouvrir un compte</button></p><p class="auth-switch" style="margin-top:6px">Admin ? <button class="link-btn" data-link="/admin/login">Accès admin</button></p></div></div></div>`;
  document.querySelector("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const c = getClients().find(x => x.email === fd.get("email") && x.password === fd.get("password"));
    if (!c) { document.querySelector("#loginError").hidden = false; return; }
    setSession({ role:"client", name:c.name, email:c.email, clientId:c.id, accountRaw:c.accountRaw, account:c.account, balance:c.balance });
    navigate("/client");
  });
  document.querySelectorAll("[data-link]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.link)));
}

function renderClientRegister() {
  app.innerHTML = `<div class="auth-page"><div class="auth-left"><div class="auth-brand"><div class="auth-logo">FS</div><span>FraudShield Bank</span></div><div class="auth-hero"><h1>Ouvrez votre compte<br>en quelques minutes</h1><p>Rejoignez FraudShield Bank et bénéficiez d'une protection avancée contre la fraude bancaire.</p><div class="auth-features"><div class="auth-feature"><span class="feat-icon">⚡</span><div><strong>Ouverture rapide</strong><span>100% en ligne</span></div></div><div class="auth-feature"><span class="feat-icon">🛡️</span><div><strong>Protégé</strong><span>Système anti-fraude IA</span></div></div><div class="auth-feature"><span class="feat-icon">📱</span><div><strong>Multi-appareils</strong><span>Accès partout</span></div></div></div></div></div><div class="auth-right"><div class="auth-card"><div class="auth-card-header"><div class="auth-logo sm">FS</div><div><h2>Créer un compte</h2><p>Remplissez le formulaire ci-dessous</p></div></div><form id="registerForm"><div class="field"><label>Nom complet</label><input name="name" type="text" placeholder="Prénom Nom" required></div><div class="field"><label>Adresse e-mail</label><input name="email" type="email" placeholder="vous@exemple.ma" required></div><div class="field"><label>Mot de passe</label><input name="password" type="password" placeholder="Min. 6 caractères" minlength="6" required></div><p class="form-error" id="registerError" hidden>Un compte avec cet e-mail existe déjà.</p><button class="btn-primary full" type="submit">Créer mon compte</button></form><p class="auth-switch" style="margin-top:18px">Déjà client ? <button class="link-btn" data-link="/client/login">Se connecter</button></p></div></div></div>`;
  document.querySelector("#registerForm").addEventListener("submit", e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const clients = getClients();
    const email = fd.get("email").trim();
    if (clients.some(c => c.email === email)) { document.querySelector("#registerError").hidden = false; return; }
    const accountRaw = Math.floor(100000 + Math.random() * 900000);
    const nc = { email, password:fd.get("password"), name:fd.get("name").trim(), id:Date.now(), accountRaw, account:`MA64 ${accountRaw}`, balance:0, cardsCount:0 };
    clients.push(nc);
    saveClients(clients);
    setSession({ role:"client", name:nc.name, email:nc.email, clientId:nc.id, accountRaw:nc.accountRaw, account:nc.account, balance:nc.balance });
    navigate("/client");
  });
  document.querySelectorAll("[data-link]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.link)));
}

function renderAdminLogin() {
  app.innerHTML = `<div class="auth-page admin-auth"><div class="auth-left"><div class="auth-brand"><div class="auth-logo">FS</div><span>FraudShield Bank</span></div><div class="auth-hero"><h1>Console de<br>supervision fraude</h1><p>Accès réservé aux administrateurs. Surveillez et gérez les alertes en temps réel.</p><div class="auth-features"><div class="auth-feature"><span class="feat-icon">📡</span><div><strong>Surveillance 24/7</strong><span>Monitoring continu</span></div></div><div class="auth-feature"><span class="feat-icon">🚨</span><div><strong>Alertes instantanées</strong><span>Notification temps réel</span></div></div><div class="auth-feature"><span class="feat-icon">📋</span><div><strong>Audit complet</strong><span>Traçabilité totale</span></div></div></div></div></div><div class="auth-right"><div class="auth-card"><div class="auth-card-header"><div class="auth-logo sm admin">FS</div><div><h2>Espace Admin</h2><p>Connexion sécurisée administrateur</p></div></div><div class="auth-demo-hint"><span>🔑</span><span>Démo : <strong>admin@fraudshield.ma</strong> / <strong>admin123</strong></span></div><form id="adminLoginForm"><div class="field"><label>E-mail</label><input name="email" type="email" value="admin@fraudshield.ma" required></div><div class="field"><label>Mot de passe</label><input name="password" type="password" value="admin123" required></div><p class="form-error" id="loginError" hidden>Identifiants incorrects.</p><button class="btn-primary full admin-btn" type="submit">Accéder à la console</button></form><p class="auth-switch" style="margin-top:18px">Client ? <button class="link-btn" data-link="/client/login">Espace client</button></p></div></div></div>`;
  document.querySelector("#adminLoginForm").addEventListener("submit", e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const admin = getAdmins().find(a => a.email === fd.get("email") && a.password === fd.get("password"));
    if (!admin) { document.querySelector("#loginError").hidden = false; return; }
    setSession({ role:"admin", name:admin.name, email:admin.email });
    navigate("/admin");
  });
  document.querySelectorAll("[data-link]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.link)));
}

/* ══════════════════════════════════════════════════════════════ CLIENT ══════════════════════════════════════════════════════════════ */
function renderClient(session) {
  const myTx = getTransactions().filter(t => Number(t.clientId) === Number(session.clientId));
  const myTransfers = getTransfers().filter(t => t.from === session.clientId || t.to === session.clientId);
  const fraudCount = myTx.filter(t => t.isFraud && t.operationStatus !== "Bloquée").length;

  // Get current balance from localStorage (it may have changed)
  const allClients = getClients();
  const currentClient = allClients.find(c => c.id === session.clientId);
  const balance = currentClient?.balance || session.balance || 128500;

  app.innerHTML = `
  <div class="banking-app">
    <nav class="bank-nav">
      <div class="bank-nav-left"><div class="bank-logo">FS</div><span class="bank-name">FraudShield Bank</span></div>
      <div class="bank-nav-right">
        ${fraudCount > 0 ? `<div class="nav-alert-badge">🚨 ${fraudCount}</div>` : ""}
        <div class="nav-user"><div class="nav-avatar">${session.name.charAt(0)}</div><div class="nav-user-info"><span class="nav-user-name">${session.name}</span><span class="nav-user-role">Client particulier</span></div></div>
        <button class="nav-logout" id="logoutButton" title="Déconnexion"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
      </div>
    </nav>

    <div class="bank-main">
      <div class="bank-content">
        <div class="dashboard-top">
          <div class="welcome-text"><p class="welcome-greeting">Bonjour, <strong>${session.name.split(" ")[0]}</strong> 👋</p><p class="welcome-sub">Voici un aperçu de votre compte</p></div>
          <div class="account-card-container">
            <div class="account-card-3d">
              <div class="card-3d-inner">
                <div class="card-top-row"><div class="card-bank-name">FraudShield Bank</div><div class="card-chip"><svg width="32" height="24" viewBox="0 0 32 24"><rect x="1" y="1" width="30" height="22" rx="4" fill="#d4a843" stroke="#b8922e" stroke-width="0.5"/><line x1="1" y1="8" x2="31" y2="8" stroke="#b8922e" stroke-width="0.5"/><line x1="1" y1="16" x2="31" y2="16" stroke="#b8922e" stroke-width="0.5"/><line x1="11" y1="1" x2="11" y2="23" stroke="#b8922e" stroke-width="0.5"/><line x1="21" y1="1" x2="21" y2="23" stroke="#b8922e" stroke-width="0.5"/></svg></div></div>
                <div class="card-balance-label">Solde disponible</div>
                <div class="card-balance-amount">${formatter.format(balance)}</div>
                <div class="card-bottom-row"><div><div class="card-label-sm">Titulaire</div><div class="card-value-sm">${session.name.toUpperCase()}</div></div><div><div class="card-label-sm">N° Compte</div><div class="card-value-sm">${session.account}</div></div><div class="card-network">VISA</div></div>
              </div>
            </div>
          </div>
        </div>

        <div class="quick-stats">
          <div class="qstat"><div class="qstat-icon blue">📊</div><div><div class="qstat-val">${myTx.length}</div><div class="qstat-label">Transactions</div></div></div>
          <div class="qstat"><div class="qstat-icon green">✅</div><div><div class="qstat-val">${myTx.filter(t => !t.isFraud).length}</div><div class="qstat-label">Traitées</div></div></div>
          <div class="qstat ${fraudCount > 0 ? "qstat-danger" : ""}"><div class="qstat-icon ${fraudCount > 0 ? "red" : "green"}">${fraudCount > 0 ? "🚨" : "🛡️"}</div><div><div class="qstat-val">${fraudCount}</div><div class="qstat-label">Alertes fraude</div></div></div>
          <div class="qstat"><div class="qstat-icon purple">💳</div><div><div class="qstat-val">${myTransfers.length}</div><div class="qstat-label">Virements</div></div></div>
        </div>

        <div class="quick-actions-bar">
          <button class="quick-action-btn primary-action" id="openTxModal">➕ Nouvelle transaction</button>
          <button class="quick-action-btn" id="openTransferModal">💸 Virement</button>
          <button class="quick-action-btn" id="openCardsModal">💳 Mes cartes</button>
          <button class="quick-action-btn" id="scrollToHistory">📋 Historique</button>
        </div>

        <div id="txFeedback" class="tx-feedback-bar" style="display:none"></div>

        <div class="section-card" id="historySection">
          <div class="sc-header"><div><h2>Dernières opérations</h2><p class="sc-sub">Historique transactions et virements</p></div><button class="btn-outline" id="refreshBtn">↻ Actualiser</button></div>
          <div id="txList" class="tx-list"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Transaction Modal -->
  <div class="modal-overlay" id="txModal" style="display:none">
    <div class="modal-box">
      <div class="modal-header"><div><h2>Nouvelle transaction</h2><p>Soumettre une opération à l'analyse IA</p></div><button class="modal-close" id="closeTxModal">✕</button></div>
      <div class="modal-api-row"><span class="status-pill" id="apiStatus"><span class="status-dot"></span>Service</span></div>
      <form id="transactionForm" class="modal-form">
        <div class="modal-form-grid">
          <div class="field"><label>ID client</label><input name="id_client" type="number" value="${session.clientId}" readonly required></div>
          <div class="field"><label>Numéro de compte</label><input name="numero_compte" type="number" value="${session.accountRaw}" readonly required></div>
          <div class="field"><label>Montant (MAD)</label><div class="input-currency"><span class="currency-symbol">MAD</span><input name="montant" type="number" value="1500" min="1" step="0.01" required></div></div>
          <div class="field"><label>Date et heure</label><input name="date" type="datetime-local" required></div>
          <div class="field"><label>Type</label><select name="type_transaction" required>${typeOptions.map(o => `<option>${o}</option>`).join("")}</select></div>
          <div class="field"><label>Statut</label><select name="status_operation" required>${statusOptions.map(o => `<option>${o}</option>`).join("")}</select></div>
          <div class="field full-width"><label>Localisation</label><select name="localisation" required>${locationOptions.map(o => `<option>${o}</option>`).join("")}</select></div>
        </div>
        <div class="modal-actions"><button class="btn-outline" type="reset">Réinitialiser</button><button class="btn-primary" type="submit" id="submitBtn"><span id="submitLabel">Confirmer</span></button></div>
      </form>
      <div id="modalResult" style="display:none"></div>
    </div>
  </div>

  <!-- Transfer Modal -->
  <div class="modal-overlay" id="transferModal" style="display:none">
    <div class="modal-box">
      <div class="modal-header"><div><h2>Virement & Bénéficiaires</h2><p>Gérez vos bénéficiaires et envoyez de l'argent</p></div><button class="modal-close" id="closeTransferModal">✕</button></div>
      <div class="modal-form" id="transferBody"></div>
    </div>
  </div>

  <!-- Cards Modal -->
  <div class="modal-overlay" id="cardsModal" style="display:none">
    <div class="modal-box">
      <div class="modal-header"><div><h2>Mes cartes bancaires</h2><p>Gérez vos cartes de débit et crédit</p></div><button class="modal-close" id="closeCardsModal">✕</button></div>
      <div class="cards-container" id="cardsContainer"></div>
      <div class="modal-actions"><button class="btn-primary" onclick="document.querySelector('#cardsModal').style.display='none'">Fermer</button></div>
    </div>
  </div>`;

  document.querySelector("#logoutButton").addEventListener("click", signOut);
  document.querySelector("#openTxModal").addEventListener("click", openTxModal);
  document.querySelector("#closeTxModal").addEventListener("click", closeTxModal);
  document.querySelector("#openTransferModal").addEventListener("click", () => openTransferModal(session));
  document.querySelector("#closeTransferModal").addEventListener("click", closeTransferModal);
  document.querySelector("#openCardsModal").addEventListener("click", openCardsModal);
  document.querySelector("#closeCardsModal").addEventListener("click", closeCardsModal);
  document.querySelector("#txModal").addEventListener("click", e => { if (e.target.id === "txModal") closeTxModal(); });
  document.querySelector("#transferModal").addEventListener("click", e => { if (e.target.id === "transferModal") closeTransferModal(); });
  document.querySelector("#cardsModal").addEventListener("click", e => { if (e.target.id === "cardsModal") closeCardsModal(); });
  document.querySelector("#refreshBtn").addEventListener("click", () => renderClientHistory(session));
  document.querySelector("#scrollToHistory").addEventListener("click", () => { document.querySelector("#historySection").scrollIntoView({ behavior:"smooth" }); });
  document.querySelector("#transactionForm").addEventListener("reset", () => setTimeout(setDefaultDate, 0));
  document.querySelector("#transactionForm").addEventListener("submit", handleTxSubmit(session));

  renderClientHistory(session);
  renderCardsModal(session);
  checkApi();
}

function openTxModal() {
  const modal = document.querySelector("#txModal");
  modal.style.display = "flex";
  document.body.style.overflow = "hidden";
  setDefaultDate();
  document.querySelector("#modalResult").style.display = "none";
  document.querySelector("#transactionForm").style.display = "";
}
function closeTxModal() {
  document.querySelector("#txModal").style.display = "none";
  document.body.style.overflow = "";
}

function openTransferModal(session) {
  document.querySelector("#transferModal").style.display = "flex";
  document.body.style.overflow = "hidden";
  renderTransferModal(session);
}
function closeTransferModal() {
  document.querySelector("#transferModal").style.display = "none";
  document.body.style.overflow = "";
}

let selectedBeneficiaryId = null;

function renderTransferModal(session) {
  const body = document.querySelector("#transferBody");
  if (!body) return;
  const bens = getBeneficiaries(session.clientId);

  body.innerHTML = `
    <div class="transfer-section">
      <h3 class="transfer-subtitle">➕ Ajouter un bénéficiaire</h3>
      <p class="transfer-hint">Entrez le numéro de compte d'un client FraudShield Bank.</p>
      <form id="addBenForm" class="add-ben-form">
        <div class="field" style="flex:1"><label>Numéro de compte</label><input name="account" type="number" placeholder="Ex: 923410" required></div>
        <button class="btn-primary" type="submit">Ajouter</button>
      </form>
      <p class="form-error" id="benError" hidden></p>
      <p class="form-success" id="benOk" hidden></p>
    </div>

    <div class="transfer-section">
      <h3 class="transfer-subtitle">👥 Mes bénéficiaires <span class="ben-count">${bens.length}</span></h3>
      <div class="ben-list">
        ${bens.length ? bens.map(b => `
          <div class="ben-item">
            <div class="ben-avatar">${b.name.charAt(0)}</div>
            <div class="ben-info"><strong>${b.name}</strong><span>${b.account}</span></div>
            <div class="ben-actions">
              <button class="btn-outline sm" data-transfer-to="${b.id}">💸 Virer</button>
              <button class="action-btn block sm" data-rm-ben="${b.id}" title="Supprimer">🗑</button>
            </div>
          </div>`).join("") : `<p class="ben-empty">Aucun bénéficiaire enregistré. Ajoutez-en un ci-dessus.</p>`}
      </div>
    </div>

    <div class="transfer-section" id="transferFormSection" style="display:none">
      <h3 class="transfer-subtitle">💸 Virement vers <span id="benTargetName" class="ben-target"></span></h3>
      <form id="transferForm">
        <div class="modal-form-grid">
          <div class="field"><label>Montant (MAD)</label><div class="input-currency"><span class="currency-symbol">MAD</span><input name="amount" type="number" value="500" min="1" step="0.01" required></div></div>
          <div class="field"><label>Motif</label><input name="reason" type="text" placeholder="Ex: Remboursement" required></div>
        </div>
        <p class="form-error" id="transferError" hidden></p>
        <div class="modal-actions"><button class="btn-outline" type="button" id="cancelTransfer">Annuler</button><button class="btn-primary" type="submit">Confirmer le virement</button></div>
      </form>
    </div>`;

  // Ajouter un bénéficiaire
  document.querySelector("#addBenForm").addEventListener("submit", e => {
    e.preventDefault();
    const accountRaw = Number(new FormData(e.currentTarget).get("account"));
    const errEl = document.querySelector("#benError");
    const okEl = document.querySelector("#benOk");
    errEl.hidden = true; okEl.hidden = true;

    const target = getClients().find(c => Number(c.accountRaw) === accountRaw);
    if (!target) { errEl.textContent = "Aucun compte trouvé avec ce numéro."; errEl.hidden = false; return; }
    if (target.id === session.clientId) { errEl.textContent = "Vous ne pouvez pas vous ajouter vous-même."; errEl.hidden = false; return; }

    const list = getBeneficiaries(session.clientId);
    if (list.some(b => b.id === target.id)) { errEl.textContent = "Ce bénéficiaire est déjà enregistré."; errEl.hidden = false; return; }

    list.push({ id: target.id, name: target.name, account: target.account, accountRaw: target.accountRaw });
    saveBeneficiaries(session.clientId, list);
    renderTransferModal(session);
  });

  // Supprimer un bénéficiaire
  document.querySelectorAll("[data-rm-ben]").forEach(b => {
    b.addEventListener("click", () => {
      const id = Number(b.dataset.rmBen);
      saveBeneficiaries(session.clientId, getBeneficiaries(session.clientId).filter(x => x.id !== id));
      renderTransferModal(session);
    });
  });

  // Choisir un bénéficiaire pour virer
  const section = document.querySelector("#transferFormSection");
  document.querySelectorAll("[data-transfer-to]").forEach(b => {
    b.addEventListener("click", () => {
      selectedBeneficiaryId = Number(b.dataset.transferTo);
      const ben = bens.find(x => x.id === selectedBeneficiaryId);
      document.querySelector("#benTargetName").textContent = ben ? `${ben.name} (${ben.account})` : "";
      document.querySelector("#transferError").hidden = true;
      section.style.display = "";
      section.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Binding unique du formulaire de virement
  document.querySelector("#transferForm").addEventListener("submit", handleTransferSubmit(session));
  document.querySelector("#cancelTransfer").addEventListener("click", () => { section.style.display = "none"; selectedBeneficiaryId = null; });
}

function openCardsModal() {
  document.querySelector("#cardsModal").style.display = "flex";
  document.body.style.overflow = "hidden";
}
function closeCardsModal() {
  document.querySelector("#cardsModal").style.display = "none";
  document.body.style.overflow = "";
}

function handleTxSubmit(session) {
  return async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = document.querySelector("#submitBtn");
    const fd = new FormData(form);

    btn.disabled = true;
    document.querySelector("#submitLabel").textContent = "Analyse en cours…";

    const payload = {
      id_client: Number(fd.get("id_client")),
      numero_compte: Number(fd.get("numero_compte")),
      type_transaction: fd.get("type_transaction"),
      status_operation: fd.get("status_operation"),
      localisation: fd.get("localisation"),
      date: toApiDate(fd.get("date")),
      montant: Number(fd.get("montant")),
    };

    try {
      const res = await fetch("/predict", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || "Erreur");

      const prob = Number(result.fraud_probability || 0);
      const isFraud = Boolean(result.is_fraud);

      addTransaction(payload, result, session);

      // Déduct amount from balance if transaction succeeds
      if (!isFraud) {
        const clients = getClients();
        const idx = clients.findIndex(c => c.id === session.clientId);
        if (idx >= 0) {
          clients[idx].balance -= payload.montant;
          saveClients(clients);
          session.balance = clients[idx].balance;
          setSession(session);
        }
      }

      renderClient(session);
      showModalResult(payload, prob, isFraud);
      showFeedbackBar(prob, isFraud);
    } catch (err) {
      showModalResult(payload, 0, false, err.message);
    } finally {
      btn.disabled = false;
      document.querySelector("#submitLabel").textContent = "Confirmer";
    }
  };
}

function handleTransferSubmit(session) {
  return e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const recipientId = selectedBeneficiaryId;
    const amount = Number(fd.get("amount"));
    const reason = fd.get("reason");
    const errEl = document.querySelector("#transferError");

    if (!recipientId) { errEl.hidden = false; errEl.textContent = "Sélectionnez un bénéficiaire"; return; }
    if (amount <= 0) { errEl.hidden = false; errEl.textContent = "Montant invalide"; return; }

    const clients = getClients();
    const senderIdx = clients.findIndex(c => c.id === session.clientId);
    const recipientIdx = clients.findIndex(c => c.id === recipientId);

    if (senderIdx < 0 || recipientIdx < 0) return;
    if (clients[senderIdx].balance < amount) { document.querySelector("#transferError").hidden = false; document.querySelector("#transferError").textContent = "Solde insuffisant"; return; }

    // Effectuer le virement
    clients[senderIdx].balance -= amount;
    clients[recipientIdx].balance += amount;
    saveClients(clients);

    // Enregistrer le virement
    const transfers = getTransfers();
    transfers.unshift({
      id: `TR-${Date.now().toString().slice(-6)}`,
      from: session.clientId,
      to: recipientId,
      amount: amount,
      reason: reason,
      date: new Date().toISOString(),
      status: "Complété",
    });
    saveTransfers(transfers);

    session.balance = clients[senderIdx].balance;
    setSession(session);

    closeTransferModal();
    e.currentTarget.reset();
    renderClient(session);

    // Afficher confirmation
    const feedback = document.querySelector("#txFeedback");
    if (feedback) {
      feedback.style.display = "";
      feedback.className = "tx-feedback-bar fb-success";
      feedback.innerHTML = `<span>✅</span><span><strong>Virement effectué !</strong> ${formatter.format(amount)} envoyé à ${clients[recipientIdx].name}.</span>`;
      setTimeout(() => { feedback.style.display = "none"; }, 5000);
    }
  };
}

function showModalResult(payload, prob, isFraud, errMsg) {
  const form = document.querySelector("#transactionForm");
  const result = document.querySelector("#modalResult");
  form.style.display = "none";
  result.style.display = "";

  if (errMsg) {
    result.innerHTML = `<div class="modal-result error"><div class="mr-icon">❌</div><h3>Transaction échouée</h3><p>${errMsg}</p><button class="btn-outline" id="retryBtn">Réessayer</button></div>`;
    document.querySelector("#retryBtn").addEventListener("click", () => { form.style.display = ""; result.style.display = "none"; });
    return;
  }

  const pct = (prob * 100).toFixed(0);
  const color = isFraud ? "#dc2626" : "#16a34a";
  const angle = Math.round(prob * 360);

  result.innerHTML = `<div class="modal-result ${isFraud ? "fraud" : "safe"}"><div class="mr-ring-wrap"><div class="mr-ring" style="background:conic-gradient(${color} ${angle}deg, #e5e7eb ${angle}deg)"><div class="mr-ring-inner">${pct}%</div></div><p class="mr-ring-label">Score de risque IA</p></div><div class="mr-verdict ${isFraud ? "fraud" : "safe"}"><strong>${isFraud ? "🚨 Transaction suspecte" : "✅ Transaction validée"}</strong><p>${isFraud ? "Risque élevé de fraude. Transmis à la supervision." : "Aucune anomalie détectée."}</p></div><div class="mr-details"><div class="mr-row"><span>Montant</span><strong>${formatter.format(payload.montant)}</strong></div><div class="mr-row"><span>Type</span><strong>${payload.type_transaction}</strong></div><div class="mr-row"><span>Localisation</span><strong>${payload.localisation}</strong></div><div class="mr-row"><span>Probabilité</span><strong style="color:${color}">${pct}%</strong></div></div><div class="mr-actions"><button class="btn-outline" id="newTxBtn">Nouvelle</button><button class="btn-primary" onclick="closeTxModal()">Fermer</button></div></div>`;

  document.querySelector("#newTxBtn").addEventListener("click", () => {
    result.style.display = "none";
    form.style.display = "";
    form.reset();
    setTimeout(setDefaultDate, 0);
  });
}

function showFeedbackBar(prob, isFraud) {
  const bar = document.querySelector("#txFeedback");
  if (!bar) return;
  bar.style.display = "";
  bar.className = `tx-feedback-bar ${isFraud ? "fb-danger" : "fb-success"}`;
  bar.innerHTML = isFraud
    ? `<span>🚨</span><span><strong>Alerte fraude</strong> (${(prob*100).toFixed(0)}%) — Dossier en attente de supervision.</span>`
    : `<span>✅</span><span><strong>Transaction traitée</strong> — Aucune fraude détectée (${(prob*100).toFixed(0)}%).</span>`;
  setTimeout(() => { bar.style.display = "none"; }, 8000);
}

function addTransaction(payload, result, session) {
  const prob = Number(result.fraud_probability || 0);
  const isFraud = Boolean(result.is_fraud);
  const txs = getTransactions();
  txs.unshift({
    id: `TX-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    clientName: session.name,
    clientId: payload.id_client,
    accountRaw: payload.numero_compte,
    amount: payload.montant,
    location: payload.localisation,
    type: payload.type_transaction,
    status: payload.status_operation,
    probability: prob,
    isFraud,
    aiResponse: isFraud ? "Fraude suspectée" : "Transaction normale",
    operationStatus: isFraud ? "En attente admin" : "Traité",
    reviewStatus: isFraud ? "Alerte fraude" : "Traité",
    alertRead: false,
  });
  saveTransactions(txs);
}

function renderClientHistory(session) {
  const container = document.querySelector("#txList");
  if (!container) return;

  const items = getTransactions().filter(t => Number(t.clientId) === Number(session.clientId));
  const transfers = getTransfers().filter(t => t.from === session.clientId || t.to === session.clientId);
  const allItems = [
    ...items.map(t => ({ type:"tx", ...t })),
    ...transfers.map(t => ({ type:"transfer", ...t }))
  ].sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

  if (!allItems.length) {
    container.innerHTML = `<div class="tx-empty"><span>💳</span><p>Aucune opération pour le moment.</p></div>`;
    return;
  }

  container.innerHTML = allItems.map(item => {
    if (item.type === "transfer") {
      const isFrom = item.from === session.clientId;
      const otherClient = getClients().find(c => c.id === (isFrom ? item.to : item.from))?.name || "Client";
      return `
      <div class="tx-item">
        <div class="tx-icon-wrap tx-icon-blue">💸</div>
        <div class="tx-info">
          <div class="tx-title">${isFrom ? "Virement envoyé" : "Virement reçu"} — ${item.reason}</div>
          <div class="tx-meta">${formatDateShort(item.date)} · ${otherClient}</div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${isFrom ? "" : "tx-amount-green"}">${isFrom ? "-" : "+"}${formatter.format(item.amount)}</div>
          <div class="tx-status-wrap"><span class="tx-badge safe">Complété</span></div>
        </div>
      </div>`;
    } else {
      return `
      <div class="tx-item ${item.isFraud && item.operationStatus !== "Bloquée" ? "tx-fraud" : ""}">
        <div class="tx-icon-wrap ${item.isFraud ? "tx-icon-red" : "tx-icon-blue"}">${txTypeIcon(item.type)}</div>
        <div class="tx-info">
          <div class="tx-title">${item.type || "Transaction"}</div>
          <div class="tx-meta">${formatDateShort(item.createdAt)} · ${item.location}</div>
        </div>
        <div class="tx-right">
          <div class="tx-amount">-${formatter.format(item.amount)}</div>
          <div class="tx-status-wrap">
            <span class="tx-badge ${statusClass(item.operationStatus)}">${item.operationStatus || "En traitement"}</span>
            <span class="tx-risk ${riskClass(item.probability)}">${(item.probability*100).toFixed(0)}%</span>
          </div>
        </div>
      </div>`;
    }
  }).join("");
}

function renderCardsModal(session) {
  const container = document.querySelector("#cardsContainer");
  if (!container) return;

  const client = getClients().find(c => c.id === session.clientId);
  const accStr = String(client?.accountRaw || session.accountRaw || "000000").padStart(6, "0");
  const last4 = accStr.slice(-4);

  // Carte de débit principale (toujours présente) + carte de crédit
  const cards = [
    { brand:"VISA", kind:"Carte de débit",  last4: last4,            expiry:"12/27", isDefault:true,  gradient:"linear-gradient(135deg,#1338a8,#2563eb)" },
    { brand:"Mastercard", kind:"Carte de crédit", last4: ("" + (Number(last4) + 1357)).slice(-4), expiry:"08/26", isDefault:false, gradient:"linear-gradient(135deg,#1e293b,#475569)" },
  ];

  container.innerHTML = `<div class="cards-list">${cards.map(c => `
    <div class="bank-card-visual" style="background:${c.gradient}">
      <div class="bcv-top">
        <span class="bcv-kind">${c.kind}</span>
        ${c.isDefault ? '<span class="bcv-default">Principale</span>' : ""}
      </div>
      <div class="bcv-chip">
        <svg width="36" height="28" viewBox="0 0 36 28"><rect x="1" y="1" width="34" height="26" rx="5" fill="#e9c66a" stroke="#c9a23f" stroke-width="0.6"/><line x1="1" y1="10" x2="35" y2="10" stroke="#c9a23f" stroke-width="0.6"/><line x1="1" y1="18" x2="35" y2="18" stroke="#c9a23f" stroke-width="0.6"/><line x1="13" y1="1" x2="13" y2="27" stroke="#c9a23f" stroke-width="0.6"/><line x1="24" y1="1" x2="24" y2="27" stroke="#c9a23f" stroke-width="0.6"/></svg>
      </div>
      <div class="bcv-number">•••• •••• •••• ${c.last4}</div>
      <div class="bcv-bottom">
        <div><div class="bcv-label">Titulaire</div><div class="bcv-value">${session.name.toUpperCase()}</div></div>
        <div><div class="bcv-label">Expire</div><div class="bcv-value">${c.expiry}</div></div>
        <div class="bcv-brand">${c.brand}</div>
      </div>
    </div>`).join("")}</div>`;
}

function setApiStatus(online) {
  const el = document.querySelector("#apiStatus");
  if (!el) return;
  el.classList.toggle("online", online);
  el.classList.toggle("offline", !online);
  el.innerHTML = `<span class="status-dot"></span>${online ? "API connectée" : "API hors ligne"}`;
}
async function checkApi() {
  try { const r = await fetch("/health"); setApiStatus(r.ok); }
  catch { setApiStatus(false); }
}

/* ══════════════════════════════════════════════════════════════ ADMIN ══════════════════════════════════════════════════════════════ */

// Fusionne transactions ET virements en une liste unifiée pour l'admin
function getAdminOperations() {
  const clients = getClients();
  const nameOf = id => clients.find(c => c.id === id)?.name || "Client";
  const accOf = id => clients.find(c => c.id === id)?.accountRaw || "--";

  const txs = getTransactions().map(t => ({ ...t, kind: "tx" }));

  const transfers = getTransfers().map(tr => ({
    kind: "transfer",
    id: tr.id,
    createdAt: tr.date,
    clientName: nameOf(tr.from),
    clientId: tr.from,
    accountRaw: accOf(tr.from),
    amount: tr.amount,
    location: `→ ${nameOf(tr.to)}`,
    type: "Virement",
    status: tr.status,
    probability: tr.probability || 0,
    isFraud: tr.isFraud || false,
    aiResponse: tr.reason ? `Motif : ${tr.reason}` : "Virement entre clients",
    operationStatus: tr.operationStatus || (tr.status === "Bloquée" ? "Bloquée" : "Traité"),
    reviewStatus: tr.reviewStatus || tr.status,
  }));

  return [...txs, ...transfers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

let currentAdminSession = null;

function refreshActiveAdminTab() {
  if (!currentAdminSession) return;
  const active = document.querySelector(".sb-item.active")?.dataset.tab || "dashboard";
  renderAdminTab(active, currentAdminSession);
}

function renderAdmin(session, tab = "dashboard") {
  currentAdminSession = session;
  const txs = getTransactions();
  const unread = txs.filter(t => t.isFraud && !t.alertRead).length;

  app.innerHTML = `<div class="admin-layout">
    <aside class="admin-sidebar">
      <div class="sb-brand"><div class="sb-logo">FS</div><div class="sb-title"><strong>FraudShield</strong><span>Admin Panel</span></div></div>
      <nav class="sb-nav">
        <div class="sb-section-label">NAVIGATION</div>
        <button class="sb-item ${tab==="dashboard"?"active":""}" data-tab="dashboard"><span class="sb-icon">📊</span> Tableau de bord</button>
        <button class="sb-item ${tab==="alerts"?"active":""}" data-tab="alerts"><span class="sb-icon">🚨</span> Alertes fraude${unread > 0 ? `<span class="sb-badge">${unread}</span>` : ""}</button>
        <div class="sb-section-label" style="margin-top:16px">GESTION</div>
        <button class="sb-item ${tab==="add-admin"?"active":""}" data-tab="add-admin"><span class="sb-icon">👥</span> Administrateurs</button>
      </nav>
      <div class="sb-footer">
        <div class="sb-user"><div class="sb-avatar">${session.name.charAt(0)}</div><div><p class="sb-uname">${session.name}</p><p class="sb-urole">Administrateur</p></div></div>
        <button class="sb-logout" id="logoutButton" title="Déconnexion"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
      </div>
    </aside>
    <main class="admin-main">
      ${unread > 0 ? `<div class="fraud-alert-banner"><span>🚨</span><div><strong>${unread} alerte(s) fraude</strong><span>Des transactions suspectes requièrent votre attention.</span></div><button class="fab-btn" data-tab="alerts">Voir →</button></div>` : ""}
      <div id="adminTabContent"></div>
    </main>
  </div>`;

  document.querySelector("#logoutButton").addEventListener("click", signOut);
  document.querySelectorAll("[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sb-item").forEach(i => i.classList.remove("active"));
      document.querySelector(`.sb-item[data-tab="${btn.dataset.tab}"]`)?.classList.add("active");
      renderAdminTab(btn.dataset.tab, session);
    });
  });

  renderAdminTab(tab, session);
}

function renderAdminTab(tab, session) {
  if (tab === "dashboard") renderAdminDashboard(session);
  else if (tab === "alerts") renderAdminAlerts(session);
  else if (tab === "add-admin") renderAddAdmin(session);
}

function renderAdminDashboard(session) {
  const txs = getAdminOperations();
  const alerts = txs.filter(t => t.isFraud && t.operationStatus !== "Bloquée" && t.operationStatus !== "Bloquee").length;
  const blocked = txs.filter(t => t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee").length;
  const safe = txs.filter(t => !t.isFraud).length;
  const avgRisk = txs.length ? txs.reduce((s,t) => s + Number(t.probability||0), 0) / txs.length : 0;

  document.querySelector("#adminTabContent").innerHTML = `
  <div class="admin-page-header"><h1>Tableau de bord</h1><p class="ap-sub">Vue d'ensemble — ${formatDate(new Date().toISOString())}</p></div>
  <div class="admin-metrics">
    ${adminMetric("📋","Total", txs.length, "neutral")}
    ${adminMetric("🚨","Alertes", alerts, alerts>0?"danger":"ok")}
    ${adminMetric("🔒","Bloquées", blocked, blocked>0?"warn":"ok")}
    ${adminMetric("✅","Normales", safe, "ok")}
    ${adminMetric("📈","Risque moyen", `${(avgRisk*100).toFixed(1)}%`, avgRisk>0.4?"danger":"ok")}
  </div>
  <div class="admin-table-section">
    <div class="admin-table-card">
      <div class="atc-header"><div><h2>Toutes les transactions</h2><p class="ap-sub">Consultez et gérez chaque opération.</p></div><select id="riskFilter" class="filter-sel"><option value="all">Tous les dossiers</option><option value="fraud">Alertes fraude</option><option value="safe">Transactions normales</option><option value="blocked">Opérations bloquées</option></select></div>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>ID</th><th>Client</th><th>Compte</th><th>Opération</th><th>Montant</th><th>Score IA</th><th>Statut fraude</th><th>Opération</th><th>Actions</th></tr></thead><tbody id="adminQueueBody"></tbody></table></div>
    </div>
    <div class="admin-priority-card"><div class="atc-header compact"><h2>🔥 Priorités</h2></div><div id="priorityList" class="priority-list-content"></div></div>
  </div>`;

  renderAdminQueue();
  renderPriorityList();
  document.querySelector("#riskFilter").addEventListener("change", renderAdminQueue);
}

function adminMetric(icon, label, value, variant) {
  return `<div class="admin-metric ${variant}"><div class="am-icon">${icon}</div><div class="am-body"><div class="am-value">${value}</div><div class="am-label">${label}</div></div></div>`;
}

function renderAdminQueue() {
  const body = document.querySelector("#adminQueueBody");
  if (!body) return;
  const filter = document.querySelector("#riskFilter")?.value || "all";
  let items = getAdminOperations();
  if (filter === "fraud") items = items.filter(t => t.isFraud);
  if (filter === "safe") items = items.filter(t => !t.isFraud);
  if (filter === "blocked") items = items.filter(t => t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee");

  body.innerHTML = items.length
    ? items.map(t => `<tr class="${t.isFraud && t.operationStatus !== "Bloquée" && t.operationStatus !== "Bloquee" ? "tr-fraud" : ""}">
        <td><code class="tid">${t.id}</code></td>
        <td><div class="td-client"><div class="td-avatar">${t.clientName?.charAt(0)}</div><div><strong>${t.clientName}</strong><small>ID ${t.clientId}</small></div></div></td>
        <td><small>${t.accountRaw || "--"}</small></td>
        <td><div class="td-op">${txTypeIcon(t.type)} ${t.type||"--"}<small>${formatDateShort(t.createdAt)}</small></div></td>
        <td><strong>${formatter.format(t.amount)}</strong></td>
        <td><span class="risk-chip ${riskClass(t.probability)}">${(Number(t.probability||0)*100).toFixed(1)}%</span><small>${t.aiResponse||""}</small></td>
        <td><span class="status-chip ${t.isFraud?"fraud":"ok"}">${t.isFraud?"🚨 Fraude":"✅ Normal"}</span></td>
        <td><span class="status-chip ${statusClass(t.operationStatus)}">${t.operationStatus||"--"}</span></td>
        <td>${adminActions(t)}</td>
      </tr>`).join("")
    : `<tr><td colspan="9" class="tbl-empty">Aucun dossier.</td></tr>`;

  document.querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", () => approveOp(b.dataset.approve)));
  document.querySelectorAll("[data-block]").forEach(b => b.addEventListener("click", () => blockOp(b.dataset.block)));
}

function adminActions(t) {
  if (t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee") return `<span class="action-muted">Bloquée</span>`;
  if (t.isFraud) return `<div class="action-btns"><button class="action-btn block" data-block="${t.id}">🔒 Bloquer</button><button class="action-btn allow" data-approve="${t.id}">✅ Autoriser</button></div>`;
  return `<button class="action-btn allow" data-approve="${t.id}">✅ Valider</button>`;
}

function renderPriorityList() {
  const el = document.querySelector("#priorityList");
  if (!el) return;
  const items = getTransactions().filter(t => t.isFraud && t.operationStatus !== "Bloquée" && t.operationStatus !== "Bloquee").sort((a,b) => b.probability - a.probability).slice(0,5);
  el.innerHTML = items.length ? items.map(t => `<div class="prio-item"><div class="prio-left"><code class="tid sm">${t.id}</code><span class="prio-client">${t.clientName}</span><span class="prio-detail">${formatter.format(t.amount)} · ${t.location}</span></div><div class="prio-score">${(t.probability*100).toFixed(0)}%</div></div>`).join("") : `<div class="prio-empty">✅ Aucune alerte</div>`;
}

function renderAdminAlerts(session) {
  const txs = getTransactions();
  const updated = txs.map(t => ({ ...t, alertRead: true }));
  saveTransactions(updated);
  const fraudTxs = updated.filter(t => t.isFraud);

  document.querySelector("#adminTabContent").innerHTML = `
  <div class="admin-page-header"><h1>🚨 Alertes fraude</h1><p class="ap-sub">${fraudTxs.length} dossier${fraudTxs.length>1?"s":""}</p></div>
  ${fraudTxs.length === 0 ? `<div class="admin-empty-state"><span>✅</span><h3>Aucune alerte</h3><p>Toutes les transactions sont normales.</p></div>` : `<div class="alerts-grid">${fraudTxs.map(t => `<div class="alert-card ${t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee" ? "resolved" : ""}"><div class="alc-header"><div class="alc-id-row"><code class="tid">${t.id}</code><span class="status-chip ${t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee" ? "blocked" : "fraud"}">${t.operationStatus === "Bloquée" || t.operationStatus === "Bloquee" ? "Bloquée" : "En attente"}</span></div><div class="alc-score">${(t.probability*100).toFixed(0)}<span>%</span></div></div><div class="alc-body"><div class="alc-row"><span>👤</span><span><strong>${t.clientName}</strong> · ${t.accountRaw}</span></div><div class="alc-row"><span>💰</span><span><strong>${formatter.format(t.amount)}</strong> · ${t.type}</span></div><div class="alc-row"><span>📍</span><span>${t.location} · ${formatDate(t.createdAt)}</span></div><div class="alc-row"><span>🤖</span><span>${t.aiResponse}</span></div></div>${t.operationStatus !== "Bloquée" && t.operationStatus !== "Bloquee" ? `<div class="alc-actions"><button class="action-btn block" data-block="${t.id}">🔒 Bloquer</button><button class="action-btn allow" data-approve="${t.id}">✅ Autoriser</button></div>` : `<div class="alc-resolved">✔ Traitée</div>`}</div>`).join("")}</div>`}`;

  document.querySelectorAll("[data-approve]").forEach(b => b.addEventListener("click", () => approveOp(b.dataset.approve)));
  document.querySelectorAll("[data-block]").forEach(b => b.addEventListener("click", () => blockOp(b.dataset.block)));
}

function renderAddAdmin(session) {
  const admins = getAdmins();
  document.querySelector("#adminTabContent").innerHTML = `
  <div class="admin-page-header"><h1>👥 Gestion des administrateurs</h1><p class="ap-sub">Ajoutez et gérez les admins.</p></div>
  <div class="add-admin-layout">
    <div class="add-admin-form-card"><h2>Ajouter un administrateur</h2><p class="ap-sub">Le nouvel admin aura accès à la console.</p>
      <form id="addAdminForm"><div class="field"><label>Nom complet</label><input name="name" type="text" placeholder="Prénom Nom" required></div><div class="field"><label>E-mail</label><input name="email" type="email" placeholder="admin@fraudshield.ma" required></div><div class="field"><label>Mot de passe</label><input name="password" type="password" placeholder="Min. 6 caractères" minlength="6" required></div><p class="form-error" id="addAdminErr" hidden>Cet e-mail existe déjà.</p><p class="form-success" id="addAdminOk" hidden>✅ Admin ajouté.</p><button class="btn-primary full" type="submit">Ajouter</button></form>
    </div>
    <div class="admin-list-card"><div class="alc2-header"><h2>Administrateurs actifs</h2><span class="admin-count-badge">${admins.length}</span></div>
      <div class="admin-list" id="adminListEl">${admins.map((a, i) => `<div class="admin-list-item"><div class="ali-avatar">${a.name.charAt(0)}</div><div class="ali-info"><strong>${a.name}</strong><span>${a.email}</span>${a.createdAt ? `<span class="ali-since">Créé le ${formatDate(a.createdAt)}</span>` : ""}</div><div class="ali-actions"><span class="status-chip ok">Actif</span>${i > 0 ? `<button class="action-btn block sm" data-rm="${a.email}">🗑</button>` : ""}</div></div>`).join("")}</div>
    </div>
  </div>`;

  document.querySelector("#addAdminForm").addEventListener("submit", e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const admins = getAdmins();
    const email = fd.get("email").trim();
    document.querySelector("#addAdminErr").hidden = true;
    document.querySelector("#addAdminOk").hidden = true;
    if (admins.some(a => a.email === email)) { document.querySelector("#addAdminErr").hidden = false; return; }
    admins.push({ name:fd.get("name").trim(), email, password:fd.get("password"), role:"admin", createdAt:new Date().toISOString() });
    saveAdmins(admins);
    e.currentTarget.reset();
    document.querySelector("#addAdminOk").hidden = false;
    setTimeout(() => renderAddAdmin(session), 1200);
  });

  document.querySelectorAll("[data-rm]").forEach(b => {
    b.addEventListener("click", () => {
      const email = b.dataset.rm;
      saveAdmins(getAdmins().filter(a => a.email !== email));
      renderAddAdmin(session);
    });
  });
}

function approveOp(id) {
  if (String(id).startsWith("TR-")) {
    const transfers = getTransfers().map(t => t.id === id
      ? { ...t, operationStatus:"Traité", reviewStatus:"Validé par admin", status:"Complété", isFraud:false }
      : t);
    saveTransfers(transfers);
  } else {
    const txs = getTransactions().map(t => t.id === id ? { ...t, operationStatus:"Traité", reviewStatus:"Traité par admin" } : t);
    saveTransactions(txs);
  }
  refreshActiveAdminTab();
}

function blockOp(id) {
  if (String(id).startsWith("TR-")) {
    const transfers = getTransfers();
    const idx = transfers.findIndex(t => t.id === id);
    if (idx >= 0 && transfers[idx].operationStatus !== "Bloquée") {
      // Annuler le virement frauduleux : on reprend l'argent au bénéficiaire et on le rend à l'expéditeur
      const clients = getClients();
      const s = clients.findIndex(c => c.id === transfers[idx].from);
      const r = clients.findIndex(c => c.id === transfers[idx].to);
      if (s >= 0 && r >= 0) {
        clients[r].balance -= transfers[idx].amount;
        clients[s].balance += transfers[idx].amount;
        saveClients(clients);
      }
      transfers[idx] = { ...transfers[idx], operationStatus:"Bloquée", reviewStatus:"Bloquée par admin", status:"Bloquée", isFraud:true };
      saveTransfers(transfers);
    }
  } else {
    const txs = getTransactions();
    const idx = txs.findIndex(t => t.id === id);
    if (idx >= 0 && txs[idx].operationStatus !== "Bloquée") {
      // Restituer le montant si la transaction avait débité le compte (transaction normale "Traité")
      if (!txs[idx].isFraud) {
        const clients = getClients();
        const ci = clients.findIndex(c => c.id === txs[idx].clientId);
        if (ci >= 0) {
          clients[ci].balance += Number(txs[idx].amount);
          saveClients(clients);
        }
      }
      txs[idx] = { ...txs[idx], operationStatus:"Bloquée", reviewStatus:"Bloquée par admin" };
      saveTransactions(txs);
    }
  }
  refreshActiveAdminTab();
}

/* ══════════════════════════════════════════════════════════════ BOOT ══════════════════════════════════════════════════════════════ */
window.addEventListener("popstate", route);
route();
