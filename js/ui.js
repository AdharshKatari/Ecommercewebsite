/* =========================================================
   GROWCUS — Shared UI helpers
   ========================================================= */

function ensureToastHost(){
  let host = document.getElementById("toastHost");
  if(!host){
    host = document.createElement("div");
    host.id = "toastHost";
    document.body.appendChild(host);
  }
  return host;
}

function toast(msg, type="success"){
  const host = ensureToastHost();
  const el = document.createElement("div");
  el.className = `toast ${type === "success" ? "" : type}`;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => {
    el.classList.add("fade-out");
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function openModal(id){ document.getElementById(id).classList.add("open"); }
function closeModal(id){ document.getElementById(id).classList.remove("open"); }

document.addEventListener("click", (e) => {
  if(e.target.classList && e.target.classList.contains("modal-backdrop")){
    e.target.classList.remove("open");
  }
});

function initials(name){
  return (name || "").split(" ").filter(Boolean).slice(0,2).map(w => w[0]).join("").toUpperCase();
}

function fmtINR(n){
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

/* Builds the top bar shared across all four portals: institute
   branding on the left, signed-in user + logout on the right. */
function renderTopbar(mountId, session, instituteName, roleLabel){
  const el = document.getElementById(mountId);
  if(!el) return;
  el.innerHTML = `
    <div class="topbar__brand">
      <span class="topbar__badge">${initials(instituteName)}</span>
      <div>
        <div class="topbar__institute">${instituteName}</div>
        <div class="topbar__role">${roleLabel} Portal</div>
      </div>
    </div>
    <div class="topbar__user">
      <div class="topbar__userinfo">
        <span class="topbar__username">${session.name}</span>
        <span class="topbar__loginid">${session.loginId}</span>
      </div>
      <div class="topbar__avatar">${initials(session.name)}</div>
      <button class="btn logout-btn" id="logoutBtn" type="button">Log out</button>
    </div>
  `;
  document.getElementById("logoutBtn").addEventListener("click", () => {
    GrowcusDB.logout();
    toast("You have been logged out.");
    setTimeout(() => window.location.href = "index.html", 500);
  });
}

/* Simple client-side section router used inside each portal:
   nav links carry data-target, sections carry matching ids. */
function initSectionRouter(navSelector, sectionAttr="data-section"){
  const links = document.querySelectorAll(navSelector);
  links.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.getAttribute("data-target");
      links.forEach(l => l.classList.remove("active"));
      link.classList.add("active");
      document.querySelectorAll(`[${sectionAttr}]`).forEach(sec => {
        sec.hidden = sec.getAttribute(sectionAttr) !== target;
      });
      const heading = document.getElementById("pageHeading");
      if(heading) heading.textContent = link.dataset.label || link.textContent.trim();
      window.scrollTo({top:0, behavior:"smooth"});
    });
  });
}