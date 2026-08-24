/* =========================================================
   GROWCUS — Student portal
   ========================================================= */
let session, db, inst, code, me;

const LANES = ["Solo Quest", "Time-Attack", "Team Objective"];
const RANKS = [
  { min:0, name:"Rookie Runner" }, { min:1000, name:"Track Explorer" },
  { min:2500, name:"Momentum Chaser" }, { min:4000, name:"Calculus Knight" },
  { min:6000, name:"Streak Legend" }
];

function boot(){
  session = GrowcusDB.requireSession(["student"]);
  if(!session) return;
  db = GrowcusDB.load();
  code = session.institute;
  inst = db.institutes[code];
  me = (db.students[code]||[]).find(s => s.id === session.loginId) || (db.students[code]||[])[0];

  document.body.style.setProperty("--portal-accent", "#ffb703");
  renderTopbar("topbar", session, inst.name, "Student");
  document.getElementById("sidebarInstitute").textContent = `${inst.name} · ${me ? me.grade : ""}`;

  initSectionRouter(".sidebar nav a");
  renderDashboard();
  renderQuestLanes("miniTrack", 3);
  renderQuestLanes("fullTrack", 99);
  renderGrades();
  renderTimetable();
  renderBadges();
  renderNotices();
}

function currentRank(xp){
  let r = RANKS[0];
  for(const rk of RANKS) if(xp >= rk.min) r = rk;
  return r.name;
}

function renderDashboard(){
  if(!me){
    document.getElementById("runnerName").textContent = session.name;
    document.getElementById("runnerRank").textContent = "No student record linked yet.";
    return;
  }
  document.getElementById("runnerName").textContent = me.name;
  document.getElementById("runnerRank").textContent = `${currentRank(me.xp)} · ${me.grade}`;
  document.getElementById("statXp").textContent = me.xp.toLocaleString("en-IN");
  document.getElementById("statCoins").textContent = me.coins;
  document.getElementById("statStreak").textContent = me.streak;
  document.getElementById("statAttendance").textContent = me.attendance + "%";
  const pct = Math.min(100, Math.round((me.xp / me.xpTarget) * 100));
  document.getElementById("xpFill").style.width = pct + "%";
  document.getElementById("xpLabel").textContent = `${me.xp.toLocaleString("en-IN")} / ${me.xpTarget.toLocaleString("en-IN")} XP`;
}

function myAssignments(){
  const list = (db.assignments && db.assignments[code]) || [];
  if(!me) return list;
  return list.filter(a => a.grade === me.grade || a.grade.split(" ")[0] === me.grade.split(" ")[0]);
}

function renderQuestLanes(mountId, limitPerLane){
  const assignments = myAssignments();
  db.completedQuests = db.completedQuests || {};
  db.completedQuests[session.loginId] = db.completedQuests[session.loginId] || [];
  const done = db.completedQuests[session.loginId];

  const html = LANES.map((lane, i) => {
    const laneItems = assignments.filter((_, idx) => idx % LANES.length === i).slice(0, limitPerLane);
    return `
      <div class="lane">
        <div class="lane__label">${lane} lane</div>
        ${laneItems.length ? laneItems.map(a => {
          const isDone = done.includes(a.id);
          return `
            <div class="quest-card">
              <div class="quest-card__title">${a.title}</div>
              <div class="quest-card__meta">Set by ${a.by} · ${daysAgoLabel(a.date)}</div>
              <div class="quest-card__reward"><span class="coin-ico">🪙</span> +${a.xp} XP</div>
              <button class="quest-btn" data-id="${a.id}" data-xp="${a.xp}" ${isDone ? "disabled" : ""}>${isDone ? "✓ Completed" : "Launch quest 🚀"}</button>
            </div>
          `;
        }).join("") : `<div style="color:#8b7fc0; font-size:.8rem; padding:1rem 0;">No quests in this lane yet.</div>`}
      </div>
    `;
  }).join("");
  document.getElementById(mountId).innerHTML = html;

  document.querySelectorAll(`#${mountId} .quest-btn:not(:disabled)`).forEach(btn => {
    btn.addEventListener("click", () => completeQuest(btn));
  });
}

function completeQuest(btn){
  const xp = Number(btn.dataset.xp);
  const id = btn.dataset.id;
  btn.disabled = true; btn.textContent = "✓ Completed";
  if(me){
    me.xp += xp;
    me.coins += Math.round(xp / 10);
    me.streak += 1;
    GrowcusDB.save(db);
  }
  db.completedQuests[session.loginId].push(id);
  GrowcusDB.save(db);
  toast(`✨ Quest complete! +${xp} XP, +${Math.round(xp/10)} coins.`);
  renderDashboard();
  renderQuestLanes("miniTrack", 3);
  renderQuestLanes("fullTrack", 99);
  renderBadges();
}

function renderGrades(){
  const marks = (db.grades && db.grades[code]) || {};
  const myMark = me ? marks[me.id] : null;
  document.getElementById("gradesTable").innerHTML = `
    <thead><tr><th>Subject</th><th>Latest marks</th><th>Trend</th></tr></thead>
    <tbody>
      <tr><td>Overall gradebook entry</td><td>${myMark || "Not graded yet"}</td><td>${myMark ? "📈 On track" : "—"}</td></tr>
      <tr><td>Attendance</td><td>${me ? me.attendance + "%" : "—"}</td><td>${me && me.attendance>=90 ? "📈 Strong" : "⚠️ Watch this"}</td></tr>
    </tbody>
  `;
}

function renderTimetable(){
  const days = ["Mon","Tue","Wed","Thu","Fri","Sat"];
  const slots = ["09:00","10:00","11:00","12:00","13:40","14:40"];
  const subjects = ["Maths","Physics","English","Chemistry","Telugu","PE"];
  let html = `<table class="timetable" style="width:100%;color:#1a0f33;background:#fff;border-radius:12px;overflow:hidden;"><tr><th>Time</th>${days.map(d=>`<th>${d}</th>`).join("")}</tr>`;
  slots.forEach((s,i) => {
    html += `<tr><th>${s}</th>${days.map((d,j) => `<td class="${(i+j)%2===0?'slot-filled':''}">${(i+j)%2===0?subjects[(i+j)%subjects.length]:''}</td>`).join("")}</tr>`;
  });
  html += "</table>";
  document.getElementById("studentTimetable").innerHTML = html;
}

function renderBadges(){
  if(!me) return;
  const badges = [
    { icon:"🌅", name:"Early Bird", unlocked: me.streak >= 5 },
    { icon:"🔥", name:"7-Day Streak", unlocked: me.streak >= 7 },
    { icon:"🎯", name:"Quest Starter", unlocked: (db.completedQuests[session.loginId]||[]).length >= 1 },
    { icon:"📚", name:"5 Quests Done", unlocked: (db.completedQuests[session.loginId]||[]).length >= 5 },
    { icon:"💯", name:"Attendance Ace", unlocked: me.attendance >= 95 },
    { icon:"🏅", name:"Rank: Calculus Knight", unlocked: me.xp >= 4000 }
  ];
  document.getElementById("badgeWall").innerHTML = badges.map(b => `
    <div class="badge-tile ${b.unlocked ? "unlocked" : "locked"}">
      <div class="badge-tile__icon">${b.icon}</div>
      <div class="badge-tile__name">${b.name}</div>
    </div>
  `).join("");
}

function renderNotices(){
  const notices = db.notices[code] || [];
  document.getElementById("noticeListStudent").innerHTML = notices.length ? notices.map(n => `
    <div class="notice-item"><div class="notice-item__title">${n.title}</div><div class="notice-item__meta">${n.by} · ${daysAgoLabel(n.date)}</div><div class="notice-item__body">${n.body}</div></div>
  `).join("") : `<div class="empty-state">No notices yet.</div>`;
}

document.addEventListener("DOMContentLoaded", boot);