/* =========================================================
   GROWCUS — Admin / Owner portal
   ========================================================= */
let session, db, inst, code;

function boot(){
  session = GrowcusDB.requireSession(["admin"]);
  if(!session) return;
  db = GrowcusDB.load();
  code = session.institute;
  inst = db.institutes[code];

  document.body.style.setProperty("--portal-accent", "#1d4ed8");
  renderTopbar("topbar", session, inst.name, "Admin");
  document.getElementById("sidebarInstitute").textContent = `${inst.name} · ${code}`;

  initSectionRouter(".sidebar nav a");
  renderHero();
  renderTicker();
  renderKpis();
  renderPipelineMini();
  renderSchoolPhotos();
  renderLeadKanban();
  renderFeeStructure();
  renderDuesTable();
  renderAttendanceBars();
  renderAttendanceLog();
  renderStudentsTable();
  renderStaffTable();
  renderNoticesAdmin();
  fillSettingsForm();

  document.getElementById("addLeadBtn").addEventListener("click", () => openModal("leadModal"));
  document.getElementById("leadForm").addEventListener("submit", addLead);
  document.getElementById("addStaffBtn").addEventListener("click", () => openModal("staffModal"));
  document.getElementById("staffForm").addEventListener("submit", addStaff);
  document.getElementById("addFeeBatchBtn").addEventListener("click", () => openModal("feeBatchModal"));
  document.getElementById("feeBatchForm").addEventListener("submit", addFeeBatch);
  document.getElementById("noticeForm").addEventListener("submit", postNotice);
  document.getElementById("settingsForm").addEventListener("submit", saveSettings);
}

/* ---------- dashboard ---------- */
function renderHero(){
  document.getElementById("heroInstituteName").textContent = inst.name;
  document.getElementById("heroTagline").textContent = `${inst.tagline} · ${inst.city} · Est. ${inst.established}`;
  const students = (db.students[code]||[]).length;
  const staff = (db.staff[code]||[]).length;
  const enrolled = (db.leads[code]||[]).filter(l => l.stage === "Enrolled").length;
  document.getElementById("heroStats").innerHTML = `
    <div class="admin-hero__stat"><b>${students}</b><span>Students</span></div>
    <div class="admin-hero__stat"><b>${staff}</b><span>Staff</span></div>
    <div class="admin-hero__stat"><b>${enrolled}</b><span>Enrolled (CRM)</span></div>
  `;
}

function renderTicker(){
  const students = db.students[code]||[];
  const dues = students.filter(s => s.dues > 0).reduce((n,s) => n + s.dues, 0);
  const avgAtt = students.length ? Math.round(students.reduce((n,s) => n + s.attendance, 0) / students.length) : 0;
  const leads = (db.leads[code]||[]).length;
  fillMarquee("dashTicker", [
    `🎓 ${students.length} students enrolled`,
    `📊 ${avgAtt}% average attendance`,
    `🧲 ${leads} leads in admissions pipeline`,
    `💰 ${fmtINR(dues)} in pending dues`,
    `🏫 Multi-tenant instance: ${code}`
  ]);
}

function renderKpis(){
  const students = db.students[code]||[];
  const dues = students.filter(s => s.dues > 0);
  const duesTotal = dues.reduce((n,s) => n + s.dues, 0);
  const leads = db.leads[code]||[];
  const newThisMonth = leads.filter(l => l.stage !== "Enrolled").length;
  document.getElementById("dashKpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-card__label">Total students</div><div class="kpi-card__value">${students.length}</div><div class="kpi-card__delta up">▲ live roster</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Total staff</div><div class="kpi-card__value">${(db.staff[code]||[]).length}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Open admissions</div><div class="kpi-card__value">${newThisMonth}</div><div class="kpi-card__delta up">▲ in pipeline</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Fee dues pending</div><div class="kpi-card__value">${fmtINR(duesTotal)}</div><div class="kpi-card__delta ${dues.length ? "down" : "up"}">${dues.length} student(s) due</div></div>
  `;
}

function renderPipelineMini(){
  const leads = db.leads[code]||[];
  document.getElementById("dashPipelineMini").innerHTML = PIPELINE_STAGES.map(stage => {
    const count = leads.filter(l => l.stage === stage).length;
    return `
      <div class="kanban__col">
        <div class="kanban__col-head"><span>${stage}</span><span>${count}</span></div>
      </div>
    `;
  }).join("");
}

function renderSchoolPhotos(){
  document.getElementById("schoolPhotos").innerHTML = [
    schoolIllustrationTile(inst.name, inst.brandHue),
    schoolIllustrationTile(`${inst.name} · Sports Day`, "#0ea5e9"),
    schoolIllustrationTile(`${inst.name} · Science Lab`, "#7c3aed"),
    schoolIllustrationTile(`${inst.name} · Annual Day`, "#f59e0b")
  ].join("");
}

/* ---------- admissions CRM ---------- */
function renderLeadKanban(){
  const leads = db.leads[code]||[];
  document.getElementById("leadKanban").innerHTML = PIPELINE_STAGES.map(stage => {
    const items = leads.filter(l => l.stage === stage);
    return `
      <div class="kanban__col">
        <div class="kanban__col-head"><span>${stage}</span><span>${items.length}</span></div>
        ${items.map(l => `
          <div class="lead-card" data-id="${l.id}" title="Click to advance stage">
            <div class="lead-card__name">${l.name}</div>
            <div class="lead-card__meta">${l.grade} · ${l.source}</div>
            <div class="lead-card__meta">${l.phone}</div>
          </div>
        `).join("")}
      </div>
    `;
  }).join("");

  document.querySelectorAll("#leadKanban .lead-card").forEach(card => {
    card.addEventListener("click", () => advanceLead(card.dataset.id));
  });
}

function advanceLead(id){
  const lead = (db.leads[code]||[]).find(l => l.id === id);
  if(!lead) return;
  const idx = PIPELINE_STAGES.indexOf(lead.stage);
  if(idx < PIPELINE_STAGES.length - 1){
    lead.stage = PIPELINE_STAGES[idx + 1];
    if(lead.stage === "Enrolled"){
      db.students[code] = db.students[code] || [];
      const newId = `${code}-STU-${100 + db.students[code].length + 1}`;
      db.students[code].push({
        id: newId, name: lead.name, roll: `${lead.grade.replace(/\D/g,"") || "0"}-N-${db.students[code].length+1}`,
        grade: lead.grade, attendance: 100, xp: 0, xpTarget: 5000, streak: 0, coins: 0,
        feeStatus: "Due", dues: (inst.feeStructure[0] && inst.feeStructure[0].amount) || 5000
      });
      toast(`🎉 ${lead.name} enrolled and added to the student roster!`);
    } else {
      toast(`Moved ${lead.name} to "${lead.stage}".`);
    }
    GrowcusDB.save(db);
    renderLeadKanban();
    renderPipelineMini();
    renderKpis();
    renderHero();
    renderStudentsTable();
  } else {
    toast("This lead is already fully enrolled.", "info");
  }
}

function addLead(e){
  e.preventDefault();
  db.leads[code] = db.leads[code] || [];
  db.leads[code].unshift({
    id: "L-" + Date.now(),
    name: document.getElementById("leadName").value,
    grade: document.getElementById("leadGrade").value,
    phone: document.getElementById("leadPhone").value,
    source: document.getElementById("leadSource").value,
    stage: "Inquiry",
    date: new Date().toISOString().slice(0,10)
  });
  GrowcusDB.save(db);
  e.target.reset();
  closeModal("leadModal");
  toast("🧲 New lead added to Inquiry stage.");
  renderLeadKanban();
  renderPipelineMini();
  renderKpis();
}

/* ---------- fees ---------- */
function renderFeeStructure(){
  document.getElementById("feeStructureTable").innerHTML = `
    <thead><tr><th>Batch</th><th>Amount</th><th>Cycle</th></tr></thead>
    <tbody>
      ${inst.feeStructure.map(f => `<tr><td>${f.batch}</td><td>${fmtINR(f.amount)}</td><td>${f.cycle}</td></tr>`).join("")}
    </tbody>
  `;
}

function addFeeBatch(e){
  e.preventDefault();
  inst.feeStructure.push({
    batch: document.getElementById("fbName").value,
    amount: Number(document.getElementById("fbAmount").value) || 0,
    cycle: document.getElementById("fbCycle").value
  });
  GrowcusDB.save(db);
  e.target.reset();
  closeModal("feeBatchModal");
  toast("💰 Fee batch added.");
  renderFeeStructure();
}

function renderDuesTable(){
  const students = db.students[code]||[];
  document.getElementById("duesTable").innerHTML = `
    <thead><tr><th>Student</th><th>Grade</th><th>Status</th><th>Dues</th><th></th></tr></thead>
    <tbody>
      ${students.map(s => `
        <tr>
          <td>${s.name}</td><td>${s.grade}</td>
          <td><span class="badge ${s.feeStatus === "Paid" ? "green" : s.feeStatus === "Due" ? "amber" : "red"}">${s.feeStatus}</span></td>
          <td>${fmtINR(s.dues)}</td>
          <td>${s.dues > 0 ? `<button class="btn" data-id="${s.id}" style="background:var(--portal-accent); color:#fff; padding:.4rem .8rem; font-size:.75rem;">Mark paid</button>` : "—"}</td>
        </tr>
      `).join("") || `<tr><td colspan="5">No students yet.</td></tr>`}
    </tbody>
  `;
  document.querySelectorAll("#duesTable button[data-id]").forEach(btn => {
    btn.addEventListener("click", () => markPaid(btn.dataset.id));
  });
}

function markPaid(id){
  const s = (db.students[code]||[]).find(s => s.id === id);
  if(!s) return;
  db.paymentLog[code] = db.paymentLog[code] || [];
  db.paymentLog[code].unshift({ id: "PAY-" + Date.now(), studentId: id, studentName: s.name, amount: s.dues, date: new Date().toISOString().slice(0,10) });
  s.dues = 0;
  s.feeStatus = "Paid";
  GrowcusDB.save(db);
  toast(`✅ Marked ${s.name}'s fees as paid.`);
  renderDuesTable();
  renderKpis();
  renderStudentsTable();
}

/* ---------- attendance ---------- */
function renderAttendanceBars(){
  const students = db.students[code]||[];
  document.getElementById("attendanceBars").innerHTML = students.map(s => `
    <div style="margin-bottom:1rem;">
      <div style="display:flex; justify-content:space-between; font-size:.82rem; margin-bottom:.3rem;"><span>${s.name}</span><b>${s.attendance}%</b></div>
      <div class="pbar"><div class="pbar__fill" style="width:${s.attendance}%; background:${s.attendance >= 90 ? "#16a34a" : s.attendance >= 75 ? "#f59e0b" : "#dc2626"};"></div></div>
    </div>
  `).join("") || `<div class="empty-state">No students yet.</div>`;
}

function renderAttendanceLog(){
  const log = db.attendanceLog[code]||[];
  document.getElementById("attendanceLogList").innerHTML = log.length ? log.map(l => `
    <div class="notice-item">
      <div class="notice-item__title">${l.class} · ${l.date}</div>
      <div class="notice-item__meta">Locked by ${l.by} · ${l.absentees.length} absent${l.absentees.length ? ": " + l.absentees.join(", ") : ""}</div>
    </div>
  `).join("") : `<div class="empty-state">No attendance activity yet — ask a teacher to lock a register.</div>`;
}

/* ---------- students & staff ---------- */
function renderStudentsTable(){
  const students = db.students[code]||[];
  document.getElementById("studentsTable").innerHTML = `
    <thead><tr><th>Name</th><th>Roll</th><th>Grade</th><th>Attendance</th><th>XP</th><th>Fee status</th></tr></thead>
    <tbody>
      ${students.map(s => `
        <tr>
          <td>${s.name}</td><td>${s.roll}</td><td>${s.grade}</td><td>${s.attendance}%</td><td>${s.xp.toLocaleString("en-IN")}</td>
          <td><span class="badge ${s.feeStatus === "Paid" ? "green" : s.feeStatus === "Due" ? "amber" : "red"}">${s.feeStatus}</span></td>
        </tr>
      `).join("") || `<tr><td colspan="6">No students yet.</td></tr>`}
    </tbody>
  `;
}

function renderStaffTable(){
  const staff = db.staff[code]||[];
  document.getElementById("staffTable").innerHTML = `
    <thead><tr><th>Name</th><th>Subject</th><th>Classes</th><th>Phone</th></tr></thead>
    <tbody>
      ${staff.map(s => `<tr><td>${s.name}</td><td>${s.subject}</td><td>${s.classes}</td><td>${s.phone}</td></tr>`).join("") || `<tr><td colspan="4">No staff yet.</td></tr>`}
    </tbody>
  `;
}

function addStaff(e){
  e.preventDefault();
  db.staff[code] = db.staff[code] || [];
  const newId = "T-" + (100 + db.staff[code].length + 1);
  db.staff[code].push({
    id: newId,
    name: document.getElementById("staffName").value,
    subject: document.getElementById("staffSubject").value,
    classes: document.getElementById("staffClasses").value,
    phone: document.getElementById("staffPhone").value
  });
  GrowcusDB.save(db);
  e.target.reset();
  closeModal("staffModal");
  toast("🧑‍🏫 Staff member added.");
  renderStaffTable();
  renderKpis();
  renderHero();
}

/* ---------- notices ---------- */
function postNotice(e){
  e.preventDefault();
  db.notices[code] = db.notices[code] || [];
  db.notices[code].unshift({
    id: "N-" + Date.now(),
    title: document.getElementById("noticeTitle").value,
    body: document.getElementById("noticeBody").value,
    by: "Admin Office",
    date: new Date().toISOString().slice(0,10)
  });
  GrowcusDB.save(db);
  e.target.reset();
  toast("📣 Notice published across Teacher, Student and Parent portals.");
  renderNoticesAdmin();
}

function renderNoticesAdmin(){
  const notices = db.notices[code]||[];
  document.getElementById("noticeListAdmin").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div><div class="notice-item__body">${n.body}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

/* ---------- settings ---------- */
function fillSettingsForm(){
  document.getElementById("setName").value = inst.name;
  document.getElementById("setTagline").value = inst.tagline;
  document.getElementById("setCity").value = inst.city;
  document.getElementById("setPrincipal").value = inst.principal;
}

function saveSettings(e){
  e.preventDefault();
  inst.name = document.getElementById("setName").value;
  inst.tagline = document.getElementById("setTagline").value;
  inst.city = document.getElementById("setCity").value;
  inst.principal = document.getElementById("setPrincipal").value;
  GrowcusDB.save(db);
  toast("⚙️ Institute settings saved — reflected across all portals.");
  renderTopbar("topbar", session, inst.name, "Admin");
  document.getElementById("sidebarInstitute").textContent = `${inst.name} · ${code}`;
  renderHero();
}

document.addEventListener("DOMContentLoaded", boot);
