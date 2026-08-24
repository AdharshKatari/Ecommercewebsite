/* =========================================================
   GROWCUS — Parent portal
   ========================================================= */
let session, db, inst, code, user, child;

function boot(){
  session = GrowcusDB.requireSession(["parent"]);
  if(!session) return;
  db = GrowcusDB.load();
  code = session.institute;
  inst = db.institutes[code];
  user = db.users[session.loginId] || {};
  child = (db.students[code]||[]).find(s => s.id === user.childLogin) || (db.students[code]||[])[0];

  document.body.style.setProperty("--portal-accent", "#047857");
  renderTopbar("topbar", session, inst.name, "Parent");
  document.getElementById("sidebarInstitute").textContent = `${inst.name} · ${child ? child.grade : ""}`;

  initSectionRouter(".sidebar nav a");
  renderChildCard();
  renderSafetyBanner();
  renderKpis();
  renderNoticePreview();
  renderAttendance();
  renderFees();
  renderNotices();
  renderTeachers();

  document.getElementById("payNowBtn").addEventListener("click", payNow);
}

function renderChildCard(){
  if(!child){
    document.getElementById("childName").textContent = "No student record linked yet.";
    document.getElementById("childAvatar").textContent = initials(session.name);
    return;
  }
  document.getElementById("childAvatar").textContent = initials(child.name);
  document.getElementById("childName").textContent = child.name;
  document.getElementById("childMeta").textContent = `${child.grade} · Roll No. ${child.roll}`;
  document.getElementById("childPills").innerHTML = `
    <span>📈 ${child.attendance}% attendance</span>
    <span>⚡ ${child.xp.toLocaleString("en-IN")} XP</span>
    <span>🔥 ${child.streak}-day streak</span>
    <span>💳 Fees: ${child.feeStatus}</span>
  `;
}

function todaysLogEntryForChild(){
  const log = db.attendanceLog[code] || [];
  const today = new Date().toISOString().slice(0,10);
  return log.find(l => l.date === today && l.class === (child && child.grade));
}

function renderSafetyBanner(){
  const banner = document.getElementById("safetyBanner");
  if(!child){ banner.textContent = "🛡️ No student record linked to this account yet."; return; }
  const entry = todaysLogEntryForChild();
  if(!entry){
    banner.textContent = "🛡️ Attendance not marked yet today.";
    banner.style.background = "#d1fae5"; banner.style.borderColor = "#6ee7b7"; banner.style.color = "#065f46";
  } else if(entry.absentees.includes(child.name)){
    banner.textContent = `⚠️ ${child.name} was marked absent today by ${entry.by}.`;
    banner.style.background = "#fee2e2"; banner.style.borderColor = "#fecaca"; banner.style.color = "#991b1b";
  } else {
    banner.textContent = `🛡️ ${child.name} was marked present today. Register locked by ${entry.by}.`;
    banner.style.background = "#d1fae5"; banner.style.borderColor = "#6ee7b7"; banner.style.color = "#065f46";
  }
}

function renderKpis(){
  if(!child){ document.getElementById("parentKpis").innerHTML = ""; return; }
  document.getElementById("parentKpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-card__label">Attendance</div><div class="kpi-card__value">${child.attendance}%</div></div>
    <div class="kpi-card"><div class="kpi-card__label">XP earned</div><div class="kpi-card__value">${child.xp.toLocaleString("en-IN")}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Coins</div><div class="kpi-card__value">${child.coins}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Fee dues</div><div class="kpi-card__value">${fmtINR(child.dues)}</div></div>
  `;
}

function renderNoticePreview(){
  const notices = (db.notices[code]||[]).slice(0,3);
  document.getElementById("noticePreviewParent").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

function renderAttendance(){
  if(!child){ document.getElementById("parentAttFill").style.width = "0%"; return; }
  document.getElementById("parentAttFill").style.width = child.attendance + "%";
  const log = (db.attendanceLog[code]||[]).filter(l => l.class === child.grade);
  document.getElementById("parentAttendanceLog").innerHTML = log.length ? log.map(l => `
    <div class="notice-item">
      <div class="notice-item__title">${l.date} · ${l.class}</div>
      <div class="notice-item__meta">${l.absentees.includes(child.name) ? "❌ Absent" : "✅ Present"} · Locked by ${l.by}</div>
    </div>
  `).join("") : `<div class="empty-state">No attendance records yet.</div>`;
}

function renderFees(){
  if(!child){ document.getElementById("parentFeeTable").innerHTML = ""; return; }
  const batch = inst.feeStructure.find(f => f.batch === child.grade) || inst.feeStructure[0];
  document.getElementById("parentFeeTable").innerHTML = `
    <thead><tr><th>Batch</th><th>Cycle</th><th>Amount</th><th>Status</th></tr></thead>
    <tbody>
      <tr>
        <td>${batch ? batch.batch : child.grade}</td>
        <td>${batch ? batch.cycle : "Monthly"}</td>
        <td>${fmtINR(batch ? batch.amount : child.dues)}</td>
        <td><span class="badge ${child.feeStatus === "Paid" ? "green" : child.feeStatus === "Due" ? "amber" : "red"}">${child.feeStatus}</span></td>
      </tr>
    </tbody>
  `;
  document.getElementById("payNowBtn").disabled = child.dues <= 0;
  document.getElementById("payNowBtn").textContent = child.dues > 0 ? `⚡ Pay ${fmtINR(child.dues)} now via UPI` : "✅ No dues pending";
  renderPaymentHistory();
}

function renderPaymentHistory(){
  const history = (db.paymentLog[code]||[]).filter(p => !child || p.studentId === child.id);
  document.getElementById("paymentHistory").innerHTML = history.length ? history.map(p => `
    <div class="notice-item"><div class="notice-item__title">${fmtINR(p.amount)} paid</div><div class="notice-item__meta">${p.date} · Ref: ${p.id}</div></div>
  `).join("") : `<div class="empty-state">No payments made yet.</div>`;
}

function payNow(){
  if(!child || child.dues <= 0) return;
  db.paymentLog[code] = db.paymentLog[code] || [];
  db.paymentLog[code].unshift({ id: "PAY-" + Date.now(), studentId: child.id, studentName: child.name, amount: child.dues, date: new Date().toISOString().slice(0,10) });
  child.dues = 0;
  child.feeStatus = "Paid";
  GrowcusDB.save(db);
  toast("⚡ Payment successful via UPI. Receipt saved to history.");
  renderFees();
  renderKpis();
  renderChildCard();
}

function renderNotices(){
  const notices = db.notices[code]||[];
  document.getElementById("noticeListParent").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div><div class="notice-item__body">${n.body}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

function renderTeachers(){
  const staff = db.staff[code]||[];
  document.getElementById("teacherContactTable").innerHTML = `
    <thead><tr><th>Name</th><th>Subject</th><th>Classes</th><th>Phone</th></tr></thead>
    <tbody>
      ${staff.map(s => `<tr><td>${s.name}</td><td>${s.subject}</td><td>${s.classes}</td><td>${s.phone}</td></tr>`).join("") || `<tr><td colspan="4">No teacher records yet.</td></tr>`}
    </tbody>
  `;
}

document.addEventListener("DOMContentLoaded", boot);
