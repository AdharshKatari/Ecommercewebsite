/* =========================================================
   GROWCUS — Teacher portal
   ========================================================= */
let session, db, inst, code, user, me, activeClass;

const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat"];
const SLOTS = ["09:00","10:00","11:00","12:00","13:40","14:40"];

function boot(){
  session = GrowcusDB.requireSession(["teacher"]);
  if(!session) return;
  db = GrowcusDB.load();
  code = session.institute;
  inst = db.institutes[code];
  user = db.users[session.loginId] || {};
  me = (db.staff[code]||[]).find(s => s.id === user.staffId) || (db.staff[code]||[])[0];

  document.body.style.setProperty("--portal-accent", "#7c3aed");
  renderTopbar("topbar", session, inst.name, "Teacher");
  document.getElementById("sidebarInstitute").textContent = `${inst.name} · ${me ? me.subject : user.subject || ""}`;
  document.getElementById("teacherSubHeading").textContent = me ? `${me.subject} · Classes: ${me.classes}` : "Your classes and today's to-dos.";

  activeClass = classesList()[0] || "";

  initSectionRouter(".sidebar nav a");
  renderKpis();
  renderTodayClasses();
  renderNoticePreview();
  fillClassPicker();
  renderRoster();
  renderGradebook();
  renderAssignmentList();
  renderTimetable();
  renderNotices();

  document.getElementById("classPicker").addEventListener("change", (e) => {
    activeClass = e.target.value;
    renderRoster();
    renderGradebook();
  });
  document.getElementById("lockAttendanceBtn").addEventListener("click", lockAttendance);
  document.getElementById("saveGradesBtn").addEventListener("click", saveGrades);
  document.getElementById("assignForm").addEventListener("submit", createAssignment);
}

function classesList(){
  const grades = (db.students[code]||[]).map(s => s.grade);
  return [...new Set(grades)];
}

function studentsInClass(cls){
  return (db.students[code]||[]).filter(s => s.grade === cls);
}

function renderKpis(){
  const classes = classesList();
  const myStudentCount = classes.reduce((n,c) => n + studentsInClass(c).length, 0);
  const assignments = (db.assignments && db.assignments[code]) || [];
  const notices = db.notices[code] || [];
  document.getElementById("teacherKpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-card__label">Classes taught</div><div class="kpi-card__value">${classes.length}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Students in scope</div><div class="kpi-card__value">${myStudentCount}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Assignments published</div><div class="kpi-card__value">${assignments.length}</div></div>
    <div class="kpi-card"><div class="kpi-card__label">Active notices</div><div class="kpi-card__value">${notices.length}</div></div>
  `;
}

function renderTodayClasses(){
  const classes = classesList();
  const today = DAYS[new Date().getDay() === 0 ? 5 : new Date().getDay() - 1];
  const rows = classes.map((c, i) => `
    <div class="notice-item">
      <div class="notice-item__title">${c}</div>
      <div class="notice-item__meta">${SLOTS[i % SLOTS.length]} · ${today} · ${studentsInClass(c).length} students</div>
    </div>
  `).join("");
  document.getElementById("todayClasses").innerHTML = rows || `<div class="empty-state">No classes assigned yet.</div>`;
}

function renderNoticePreview(){
  const notices = (db.notices[code] || []).slice(0,3);
  document.getElementById("teacherNoticePreview").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

function fillClassPicker(){
  const classes = classesList();
  const picker = document.getElementById("classPicker");
  picker.innerHTML = classes.map(c => `<option value="${c}">${c}</option>`).join("");
  if(activeClass) picker.value = activeClass;
}

function renderRoster(){
  const students = studentsInClass(activeClass);
  db.dayAttendance = db.dayAttendance || {};
  const key = `${code}-${activeClass}`;
  db.dayAttendance[key] = db.dayAttendance[key] || {};
  const marks = db.dayAttendance[key];

  document.getElementById("rosterGrid").innerHTML = students.length ? students.map(s => {
    const absent = marks[s.id] === "absent";
    return `
      <div class="roster-card ${absent ? "absent" : "present"}" data-id="${s.id}">
        <div class="roster-card__avatar">${initials(s.name)}</div>
        <div class="roster-card__name">${s.name}</div>
        <div class="roster-card__status">${absent ? "Absent" : "Present"}</div>
      </div>
    `;
  }).join("") : `<div class="empty-state">No students in this class yet.</div>`;

  document.querySelectorAll("#rosterGrid .roster-card").forEach(card => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      marks[id] = marks[id] === "absent" ? "present" : "absent";
      renderRoster();
      updateAbsentCount();
    });
  });
  updateAbsentCount();
}

function updateAbsentCount(){
  const key = `${code}-${activeClass}`;
  const marks = (db.dayAttendance && db.dayAttendance[key]) || {};
  const absentCount = Object.values(marks).filter(v => v === "absent").length;
  document.getElementById("absentCount").textContent = `${absentCount} marked absent`;
}

function lockAttendance(){
  const key = `${code}-${activeClass}`;
  const marks = (db.dayAttendance && db.dayAttendance[key]) || {};
  const students = studentsInClass(activeClass);
  const absentees = students.filter(s => marks[s.id] === "absent").map(s => s.name);

  db.attendanceLog[code] = db.attendanceLog[code] || [];
  db.attendanceLog[code].unshift({
    id: "AT-" + Date.now(),
    class: activeClass,
    date: new Date().toISOString().slice(0,10),
    by: me ? me.name : session.name,
    absentees
  });

  students.forEach(s => {
    if(marks[s.id] === "absent"){
      s.attendance = Math.max(0, s.attendance - 1);
    } else {
      s.attendance = Math.min(100, s.attendance + 0.2);
      s.attendance = Math.round(s.attendance * 10) / 10;
    }
  });

  GrowcusDB.save(db);
  toast(`🔒 Register locked for ${activeClass}. ${absentees.length} parent(s) notified.`);
}

function renderGradebook(){
  const students = studentsInClass(activeClass);
  db.grades = db.grades || {};
  db.grades[code] = db.grades[code] || {};
  const marks = db.grades[code];

  document.getElementById("gradebookTable").innerHTML = `
    <thead><tr><th>Student</th><th>Roll</th><th>Marks (out of 100)</th></tr></thead>
    <tbody>
      ${students.map(s => `
        <tr>
          <td>${s.name}</td>
          <td>${s.roll}</td>
          <td><input type="number" min="0" max="100" data-id="${s.id}" class="grade-input" value="${marks[s.id] || ""}" style="width:80px; padding:.35rem .5rem; border:1.5px solid var(--portal-line); border-radius:8px;"></td>
        </tr>
      `).join("") || `<tr><td colspan="3">No students in this class yet.</td></tr>`}
    </tbody>
  `;
}

function saveGrades(){
  db.grades = db.grades || {};
  db.grades[code] = db.grades[code] || {};
  document.querySelectorAll(".grade-input").forEach(inp => {
    if(inp.value !== "") db.grades[code][inp.dataset.id] = Number(inp.value);
  });
  GrowcusDB.save(db);
  toast("✅ Marks saved to gradebook.");
}

function createAssignment(e){
  e.preventDefault();
  db.assignments = db.assignments || {};
  db.assignments[code] = db.assignments[code] || [];
  db.assignments[code].unshift({
    id: "A-" + Date.now(),
    title: document.getElementById("assignTitle").value,
    grade: document.getElementById("assignGrade").value,
    xp: Number(document.getElementById("assignXp").value) || 100,
    by: me ? me.name : session.name,
    date: new Date().toISOString().slice(0,10)
  });
  GrowcusDB.save(db);
  e.target.reset();
  document.getElementById("assignXp").value = 150;
  toast("📝 Assignment published as a quest to students.");
  renderAssignmentList();
  renderKpis();
}

function renderAssignmentList(){
  const list = (db.assignments && db.assignments[code]) || [];
  document.getElementById("assignmentList").innerHTML = list.length ? list.map(a => `
    <div class="notice-item">
      <div class="notice-item__title">${a.title}</div>
      <div class="notice-item__meta">${a.grade} · +${a.xp} XP · ${daysAgoLabel(a.date)}</div>
    </div>
  `).join("") : `<div class="empty-state">No assignments published yet.</div>`;
}

function renderTimetable(){
  const classes = classesList();
  let html = `<thead><tr><th>Time</th>${DAYS.map(d=>`<th>${d}</th>`).join("")}</tr></thead><tbody>`;
  SLOTS.forEach((s,i) => {
    html += `<tr><th>${s}</th>${DAYS.map((d,j) => {
      const cls = classes.length ? classes[(i+j) % classes.length] : "";
      const filled = (i+j) % 2 === 0 && cls;
      return `<td class="${filled ? "slot-filled" : ""}">${filled ? cls : ""}</td>`;
    }).join("")}</tr>`;
  });
  html += "</tbody>";
  document.getElementById("timetableGrid").innerHTML = html;
}

function renderNotices(){
  const notices = db.notices[code] || [];
  document.getElementById("noticeListTeacher").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div><div class="notice-item__body">${n.body}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

document.addEventListener("DOMContentLoaded", boot);
