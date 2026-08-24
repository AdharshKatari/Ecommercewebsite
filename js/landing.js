/* =========================================================
   GROWCUS — Landing page logic
   ========================================================= */
const ROLE_LABEL = { admin: "Admin", teacher: "Teacher", student: "Student", parent: "Parent" };
const ROLE_PORTAL = { admin: "admin.html", teacher: "teacher.html", student: "student.html", parent: "parent.html" };
const ROLE_TAG = { admin: "ADMIN", teacher: "TEACH", student: "STU", parent: "PAR" };

let currentAuthCtx = { instituteCode: null, role: null };

function renderInstituteCards(){
  const db = GrowcusDB.load();
  const grid = document.getElementById("instituteGrid");
  grid.innerHTML = Object.values(db.institutes).map(inst => `
    <div class="institute-card card--hover">
      <div class="institute-card__head">
        <span class="institute-card__logo" style="background:${inst.brandHue}">${inst.initials}</span>
        <div>
          <h3>${inst.name}</h3>
          <div class="institute-card__meta">${inst.city} · Est. ${inst.established} · Code <strong>${inst.code}</strong></div>
        </div>
      </div>
      <p class="institute-card__tagline">"${inst.tagline}"</p>
      <div class="role-row">
        ${["admin","teacher","student","parent"].map(r => `
          <button class="role-btn" data-inst="${inst.code}" data-role="${r}" type="button">${ROLE_LABEL[r]}</button>
        `).join("")}
      </div>
    </div>
  `).join("");

  grid.querySelectorAll(".role-btn").forEach(btn => {
    btn.addEventListener("click", () => openAuth(btn.dataset.inst, btn.dataset.role));
  });
}

function demoCredentialHint(instituteCode, role){
  const db = GrowcusDB.load();
  const match = Object.entries(db.users).find(([id,u]) => u.institute === instituteCode && u.role === role);
  if(!match) return "No demo account yet for this role — use Sign up.";
  const [id, u] = match;
  return `Demo login → ID: ${id}  ·  Password: ${u.pass}`;
}

function buildExtraField(role){
  const wrap = document.getElementById("suExtraWrap");
  if(role === "teacher"){
    wrap.innerHTML = `<label for="suExtra">Subject you teach</label><input id="suExtra" placeholder="e.g. Mathematics" required>`;
  } else if(role === "student"){
    wrap.innerHTML = `<label for="suExtra">Grade / class</label><input id="suExtra" placeholder="e.g. Grade 9 - A Section" required>`;
  } else if(role === "parent"){
    wrap.innerHTML = `<label for="suExtra">Your child's login ID (if known)</label><input id="suExtra" placeholder="e.g. VMH-STU-101">`;
  } else {
    wrap.innerHTML = `<label for="suExtra">Designation</label><input id="suExtra" placeholder="e.g. Front office / Accounts">`;
  }
}

function openAuth(instituteCode, role){
  currentAuthCtx = { instituteCode, role };
  const db = GrowcusDB.load();
  const inst = db.institutes[instituteCode];
  document.getElementById("modalContext").textContent = `${inst.name} · ${ROLE_LABEL[role]}`;
  document.getElementById("demoHint").textContent = demoCredentialHint(instituteCode, role);
  document.getElementById("suInstitute").value = instituteCode;
  document.getElementById("suRole").value = role;
  buildExtraField(role);
  switchTab("login");
  openModal("authModal");
}

function switchTab(tab){
  document.getElementById("tabLogin").classList.toggle("active", tab === "login");
  document.getElementById("tabSignup").classList.toggle("active", tab === "signup");
  document.getElementById("loginForm").hidden = tab !== "login";
  document.getElementById("signupForm").hidden = tab !== "signup";
}

document.addEventListener("DOMContentLoaded", () => {
  renderInstituteCards();

  document.getElementById("getStartedTop").addEventListener("click", () => {
    document.getElementById("institutes").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("tabLogin").addEventListener("click", () => switchTab("login"));
  document.getElementById("tabSignup").addEventListener("click", () => {
    document.getElementById("suRole").value = currentAuthCtx.role || "student";
    buildExtraField(document.getElementById("suRole").value);
    switchTab("signup");
  });
  document.getElementById("suRole").addEventListener("change", (e) => buildExtraField(e.target.value));

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("loginId").value;
    const pass = document.getElementById("loginPass").value;
    const res = GrowcusDB.login(id, pass);
    if(!res.ok){ toast(res.error, "error"); return; }
    toast(`Welcome back, ${res.session.name.split(" ")[0]}!`);
    setTimeout(() => window.location.href = ROLE_PORTAL[res.session.role], 500);
  });

  document.getElementById("signupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const instituteCode = document.getElementById("suInstitute").value.trim().toUpperCase();
    const role = document.getElementById("suRole").value;
    const name = document.getElementById("suName").value.trim();
    const extraVal = document.getElementById("suExtra") ? document.getElementById("suExtra").value.trim() : "";
    let extra = {};
    if(role === "teacher") extra = { subject: extraVal || "General", staffId: "T-" + Math.floor(100+Math.random()*900) };
    if(role === "student") extra = { grade: extraVal || "Unassigned", roll: "TBD", parentLogin: "" };
    if(role === "parent") extra = { childLogin: extraVal || "" };
    if(role === "admin") extra = { title: extraVal || "Office Staff" };

    const res = GrowcusDB.signup({ instituteCode, role, name, extra });
    if(!res.ok){ toast(res.error, "error"); return; }

    toast(`Account created! Login ID: ${res.loginId}`);
    document.getElementById("modalContext").textContent = "Save these details";
    document.getElementById("demoHint").innerHTML = `Your login → <strong>${res.loginId}</strong> · password <strong>${res.pass}</strong><br>(write this down — this prototype won't email it to you)`;
    document.getElementById("loginId").value = res.loginId;
    document.getElementById("loginPass").value = res.pass;
    switchTab("login");
  });

  document.getElementById("newInstituteBtn").addEventListener("click", () => openModal("instModal"));

  document.getElementById("instForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const db = GrowcusDB.load();
    const code = document.getElementById("instCode").value.trim().toUpperCase();
    if(db.institutes[code]){ toast("That institute code is already taken.", "error"); return; }
    const name = document.getElementById("instName").value.trim();
    const city = document.getElementById("instCity").value.trim();
    const adminName = document.getElementById("instAdmin").value.trim();
    const hues = ["#1d4ed8","#7c3aed","#b45309","#0f766e","#a21caf","#0369a1"];
    db.institutes[code] = {
      code, name, tagline: "Freshly onboarded to Growcus.", established: new Date().getFullYear(),
      city, principal: adminName, initials: name.split(" ").filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase(),
      brandHue: hues[Object.keys(db.institutes).length % hues.length],
      feeStructure: [{ batch: "Default Batch", amount: 5000, cycle: "Monthly" }]
    };
    db.students[code] = []; db.staff[code] = []; db.leads[code] = []; db.notices[code] = [];
    db.attendanceLog[code] = []; db.paymentLog[code] = [];
    GrowcusDB.save(db);
    const signup = GrowcusDB.signup({ instituteCode: code, role: "admin", name: adminName, extra: { title: "Founding Admin" } });
    closeModal("instModal");
    renderInstituteCards();
    toast(`${name} is live! Admin login: ${signup.loginId} / ${signup.pass}`);
  });

  document.getElementById("resetDemoBtn").addEventListener("click", () => {
    GrowcusDB.reset();
    renderInstituteCards();
    toast("Demo data has been reset to its original state.");
  });
});