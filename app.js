const DEFAULT_API_URL = "https://script.google.com/macros/s/AKfycbwRQoN6ZhnT_EgHimLQ-W5djsP6KY3qvvFdzjVDKWkC5mf44JPVssvrX06nzu2qgaJy/exec";
const DEFAULT_API_KEY = "VLAD_PWA_KEY_2026_02_10__CHANGE_ME";

const $ = (id) => document.getElementById(id);

function getCfg() {
  return {
    apiUrl: localStorage.getItem("apiUrl") || DEFAULT_API_URL,
    apiKey: localStorage.getItem("apiKey") || DEFAULT_API_KEY
  };
}
function setCfg(apiUrl, apiKey) {
  localStorage.setItem("apiUrl", apiUrl);
  localStorage.setItem("apiKey", apiKey);
}

async function api(route, params = {}) {
  const { apiUrl, apiKey } = getCfg();
  if (!apiUrl || !apiKey) throw new Error("Setează API URL și API Key.");

  const url = new URL(apiUrl);
  url.searchParams.set("route", route);
  url.searchParams.set("key", apiKey); // simplu pentru tine

  Object.entries(params).forEach(([k,v]) => {
    if (v !== undefined && v !== null && String(v).length) url.searchParams.set(k, v);
  });

  const res = await fetch(url.toString(), { method: "GET" });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Eroare API");
  return data;
}

function render(html) { $("view").innerHTML = html; }

async function showDashboard() {
  render("Se încarcă dashboard...");
  const data = await api("kpi");
  const k = data.kpi;
  render(`
    <h3>Dashboard</h3>
    <ul>
      <li>Total rânduri stoc: <b>${k.totalRanduri}</b></li>
      <li>Produse unice: <b>${k.produseUnice}</b></li>
      <li>Carantină: <b>${k.carantina}</b></li>
      <li>Respins: <b>${k.respins}</b></li>
      <li>Expirate: <b>${k.expirate}</b></li>
      <li>Stoc scăzut (&lt;10): <b>${k.stocScazut}</b></li>
    </ul>
  `);
}

async function showStock() {
  render(`
    <h3>Stoc curent</h3>
    <input id="q" placeholder="Caută cod/denumire/lot/locație" style="width:100%"/>
    <div style="display:flex; gap:8px; margin-top:8px;">
      <input id="status" placeholder="Status (ex: CARANTINA)" style="flex:1"/>
      <input id="cat" placeholder="Categorie" style="flex:1"/>
      <button id="go">Caută</button>
    </div>
    <div id="list" style="margin-top:10px;">—</div>
  `);

  async function run() {
    $("list").innerHTML = "Se încarcă...";
    const q = $("q").value;
    const status = $("status").value;
    const categorie = $("cat").value;

    const data = await api("stock", { q, status, categorie, page: 1, pageSize: 200 });
    $("list").innerHTML = (data.items || []).map(r => `
      <div style="padding:10px; border:1px solid #eee; margin-bottom:8px;">
        <div><b>${r["Cod produs"]}</b> — ${r["Denumire"]}</div>
        <div>LOT: ${r["LOT"]} | Stoc: <b>${r["Stoc"]}</b> ${r["UM"]} | Status: ${r["Status"]}</div>
        <div>Intrare: ${r["Data intrare"]} | Exp: ${r["Data expirare"]}</div>
        <div>Locații: ${r["Locații"] || ""}</div>
        <div>Categorie: ${r["Categorie"] || ""}</div>
      </div>
    `).join("");
  }

  $("go").onclick = () => run().catch(err => $("list").innerHTML = "Eroare: " + err.message);
  await run();
}

async function showProduct() {
  render(`
    <h3>Fișă produs / lot (snapshot)</h3>
    <div style="display:flex; gap:8px;">
      <input id="cod" placeholder="Cod produs" style="flex:1"/>
      <input id="lot" placeholder="LOT (opțional)" style="flex:1"/>
      <button id="goP">Caută</button>
    </div>
    <div id="pout" style="margin-top:10px;">—</div>
  `);

  $("goP").onclick = async () => {
    $("pout").innerHTML = "Se încarcă...";
    try {
      const cod = $("cod").value.trim();
      const lot = $("lot").value.trim();
      const data = await api("product", { cod, lot });
      const lots = data.lots || [];
      if (!lots.length) return $("pout").innerHTML = "Nu am găsit.";

      $("pout").innerHTML = lots.map(x => `
        <div style="padding:10px; border:1px solid #eee; margin-bottom:8px;">
          <div><b>${x["Cod produs"]}</b> — ${x["Denumire"]}</div>
          <div>LOT: <b>${x["LOT"]}</b> | Stoc total: <b>${x.stocTotal}</b> ${x["UM"]}</div>
          <div>Status: ${x["Status"]} | Categorie: ${x["Categorie"] || ""}</div>
          <div>Intrare: ${x["Data intrare"]} | Exp: ${x["Data expirare"]}</div>
          <div>Locații: ${x.locatii || ""}</div>
        </div>
      `).join("");
    } catch (e) {
      $("pout").innerHTML = "Eroare: " + e.message;
    }
  };
}

(function boot(){
  const cfg = getCfg();
  $("apiUrl").value = cfg.apiUrl;
  $("apiKey").value = cfg.apiKey;

  $("saveBtn").onclick = () => {
    setCfg($("apiUrl").value.trim(), $("apiKey").value.trim());
    alert("Salvat.");
  };

  document.querySelectorAll("button[data-tab]").forEach(b => {
    b.onclick = async () => {
      try {
        if (b.dataset.tab === "dash") await showDashboard();
        if (b.dataset.tab === "stock") await showStock();
        if (b.dataset.tab === "product") await showProduct();
      } catch (e) {
        render("Eroare: " + e.message);
      }
    };
  });

  showDashboard().catch(e => render("Eroare: " + e.message));
})();
