/* =========================================================
   GROWCUS — Multi-Tenant Data Layer
   Every institute is isolated by `instituteCode`. All records
   (students, staff, leads, fees, notices...) carry that code,
   and every read/write in the app is scoped to the signed-in
   user's institute. Swap DB.seed() for a real API later —
   nothing else in the app needs to change.
   ========================================================= */

const DB_KEY = "growcus_db_v1";
const SESSION_KEY = "growcus_session_v1";

const GrowcusDB = {

  seed() {
    return {
      institutes: {
        VMH: {
          code: "VMH",
          name: "Vishwamithri English Medium High School",
          tagline: "Every child, a bright future.",
          established: 2004,
          city: "Madanapalle, Andhra Pradesh",
          principal: "Dr. K. Ramachandra Reddy",
          initials: "VM",
          brandHue: "#1d4ed8",
          feeStructure: [
            { batch: "Grade 9 - A Section", amount: 8500, cycle: "Monthly" },
            { batch: "Grade 10 - Board Batch", amount: 10500, cycle: "Monthly" },
            { batch: "Grade 8 - B Section", amount: 7500, cycle: "Monthly" }
          ]
        },
        SBH: {
          code: "SBH",
          name: "Swathanthra Bharathi English Medium High School",
          tagline: "Rooted in values, reaching for the stars.",
          established: 1998,
          city: "Tirupati, Andhra Pradesh",
          principal: "Smt. B. Padmavathi",
          initials: "SB",
          brandHue: "#047857",
          feeStructure: [
            { batch: "Grade 9 - Telugu Medium", amount: 6200, cycle: "Monthly" },
            { batch: "Grade 10 - Board Batch", amount: 9200, cycle: "Monthly" },
            { batch: "Grade 7 - A Section", amount: 5400, cycle: "Monthly" }
          ]
        }
      },

      /* users keyed by loginId — loginId format: {CODE}-{ROLE}-{NUM} */
      users: {
        "VMH-ADMIN-01": { pass: "admin123", role: "admin", institute: "VMH", name: "P. Suresh Kumar", title: "Administrator" },
        "VMH-TEACH-01": { pass: "teach123", role: "teacher", institute: "VMH", name: "Mrs. Lakshmi Devi", subject: "Physics", staffId: "T-101" },
        "VMH-TEACH-02": { pass: "teach123", role: "teacher", institute: "VMH", name: "Mr. Anil Varma", subject: "Mathematics", staffId: "T-102" },
        "VMH-STU-101": { pass: "stu123", role: "student", institute: "VMH", name: "Rahul Sharma", grade: "Grade 10 - Board Batch", roll: "10-A-14", parentLogin: "VMH-PAR-101" },
        "VMH-PAR-101": { pass: "par123", role: "parent", institute: "VMH", name: "Mr. Suresh Sharma", childLogin: "VMH-STU-101" },

        "SBH-ADMIN-01": { pass: "admin123", role: "admin", institute: "SBH", name: "N. Venkatesh", title: "Administrator" },
        "SBH-TEACH-01": { pass: "teach123", role: "teacher", institute: "SBH", name: "Mrs. Radha Krishnan", subject: "English", staffId: "T-201" },
        "SBH-STU-101": { pass: "stu123", role: "student", institute: "SBH", name: "Divya Reddy", grade: "Grade 10 - Board Batch", roll: "10-A-07", parentLogin: "SBH-PAR-101" },
        "SBH-PAR-101": { pass: "par123", role: "parent", institute: "SBH", name: "Mrs. Anitha Reddy", childLogin: "SBH-STU-101" }
      },

      students: {
        VMH: [
          { id: "VMH-STU-101", name: "Rahul Sharma", roll: "10-A-14", grade: "Grade 10 - Board Batch", attendance: 92, xp: 4850, xpTarget: 5000, streak: 12, coins: 640, feeStatus: "Paid", dues: 0 },
          { id: "VMH-STU-102", name: "Ayesha Khan", roll: "10-A-15", grade: "Grade 10 - Board Batch", attendance: 88, xp: 3210, xpTarget: 5000, streak: 4, coins: 310, feeStatus: "Due", dues: 10500 },
          { id: "VMH-STU-103", name: "Kiran Kumar", roll: "9-A-06", grade: "Grade 9 - A Section", attendance: 95, xp: 2870, xpTarget: 5000, streak: 21, coins: 780, feeStatus: "Paid", dues: 0 },
          { id: "VMH-STU-104", name: "Meera Iyer", roll: "8-B-11", grade: "Grade 8 - B Section", attendance: 79, xp: 1490, xpTarget: 5000, streak: 0, coins: 90, feeStatus: "Overdue", dues: 15000 }
        ],
        SBH: [
          { id: "SBH-STU-101", name: "Divya Reddy", roll: "10-A-07", grade: "Grade 10 - Board Batch", attendance: 90, xp: 4120, xpTarget: 5000, streak: 9, coins: 520, feeStatus: "Paid", dues: 0 },
          { id: "SBH-STU-102", name: "Sai Teja", roll: "9-T-03", grade: "Grade 9 - Telugu Medium", attendance: 84, xp: 2010, xpTarget: 5000, streak: 2, coins: 150, feeStatus: "Due", dues: 6200 },
          { id: "SBH-STU-103", name: "Harika Naidu", roll: "7-A-19", grade: "Grade 7 - A Section", attendance: 97, xp: 3990, xpTarget: 5000, streak: 30, coins: 900, feeStatus: "Paid", dues: 0 }
        ]
      },

      staff: {
        VMH: [
          { id: "T-101", name: "Mrs. Lakshmi Devi", subject: "Physics", classes: "10-A, 9-A", phone: "9876500101" },
          { id: "T-102", name: "Mr. Anil Varma", subject: "Mathematics", classes: "10-A, 8-B", phone: "9876500102" },
          { id: "T-103", name: "Ms. Fathima Bee", subject: "English", classes: "9-A, 8-B", phone: "9876500103" }
        ],
        SBH: [
          { id: "T-201", name: "Mrs. Radha Krishnan", subject: "English", classes: "10-A, 9-T", phone: "9876500201" },
          { id: "T-202", name: "Mr. Bhaskar Rao", subject: "Telugu", classes: "9-T, 7-A", phone: "9876500202" }
        ]
      },

      /* Admissions CRM — pipeline leads */
      leads: {
        VMH: [
          { id: "L-501", name: "Sandeep Naik", grade: "Grade 9", phone: "9000011111", stage: "Inquiry", source: "Walk-in", date: "2026-07-01" },
          { id: "L-502", name: "Pooja Reddy", grade: "Grade 6", phone: "9000022222", stage: "Application", source: "Website", date: "2026-07-03" },
          { id: "L-503", name: "Arjun Rao", grade: "Grade 10", phone: "9000033333", stage: "Document Verification", source: "Referral", date: "2026-07-04" },
          { id: "L-504", name: "Nikhila Sri", grade: "Grade 8", phone: "9000044444", stage: "Interview", source: "Walk-in", date: "2026-07-06" },
          { id: "L-505", name: "Vamsi Krishna", grade: "Grade 9", phone: "9000055555", stage: "Offer Sent", source: "Referral", date: "2026-07-08" },
          { id: "L-506", name: "Deepika Chowdary", grade: "Grade 7", phone: "9000066666", stage: "Enrolled", source: "Website", date: "2026-06-20" }
        ],
        SBH: [
          { id: "L-601", name: "Ramesh Babu", grade: "Grade 8", phone: "9000077777", stage: "Inquiry", source: "Walk-in", date: "2026-07-02" },
          { id: "L-602", name: "Swathi Reddy", grade: "Grade 9", phone: "9000088888", stage: "Interview", source: "Referral", date: "2026-07-05" },
          { id: "L-603", name: "Om Prakash", grade: "Grade 10", phone: "9000099999", stage: "Enrolled", source: "Website", date: "2026-06-18" }
        ]
      },

      notices: {
        VMH: [
          { id: "N-1", title: "Half-Yearly Exams from Aug 4", body: "Timetable has been shared with class teachers. Please check the notice board.", by: "Principal Office", date: "2026-07-10" },
          { id: "N-2", title: "Independence Day Rehearsal", body: "All students report to the ground by 8:00 AM on 12 July for rehearsal.", by: "Admin Office", date: "2026-07-09" }
        ],
        SBH: [
          { id: "N-3", title: "Fee due date extended to 20 July", body: "Late fee will not be charged till the new date.", by: "Accounts Office", date: "2026-07-08" }
        ]
      },

      attendanceLog: { VMH: [], SBH: [] },
      paymentLog: { VMH: [], SBH: [] }
    };
  },

  load() {
    let raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seeded = this.seed();
      localStorage.setItem(DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    try { return JSON.parse(raw); }
    catch (e) { const seeded = this.seed(); localStorage.setItem(DB_KEY, JSON.stringify(seeded)); return seeded; }
  },

  save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); },

  reset() { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); return this.load(); },

  /* ---- session / auth ---- */
  login(loginId, pass) {
    const db = this.load();
    const id = (loginId || "").trim().toUpperCase();
    const user = db.users[id];
    if (!user || user.pass !== pass) return { ok: false, error: "Invalid login ID or password." };
    const session = { loginId: id, role: user.role, institute: user.institute, name: user.name };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  },

  signup({ instituteCode, role, name, extra }) {
    const db = this.load();
    instituteCode = (instituteCode || "").trim().toUpperCase();
    if (!db.institutes[instituteCode]) return { ok: false, error: "Unknown institute code. Ask your institute admin for the code." };
    const roleTag = { admin: "ADMIN", teacher: "TEACH", student: "STU", parent: "PAR" }[role];
    const existingOfRole = Object.keys(db.users).filter(k => k.startsWith(`${instituteCode}-${roleTag}-`));
    const nextNum = (existingOfRole.length + 101).toString().padStart(2, "0");
    const loginId = role === "admin" ? `${instituteCode}-ADMIN-${(existingOfRole.length + 1).toString().padStart(2,"0")}` : `${instituteCode}-${roleTag}-${nextNum}`;
    const pass = Math.random().toString(36).slice(-6);
    db.users[loginId] = { pass, role, institute: instituteCode, name, ...extra };
    this.save(db);
    return { ok: true, loginId, pass };
  },

  session() {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  },

  logout() { localStorage.removeItem(SESSION_KEY); },

  requireSession(allowedRoles) {
    const s = this.session();
    if (!s || (allowedRoles && !allowedRoles.includes(s.role))) {
      window.location.href = "index.html";
      return null;
    }
    return s;
  }
};