/* =========================================================
   GROWCUS — Shared portal helpers
   ========================================================= */

const PIPELINE_STAGES = ["Inquiry","Application","Document Verification","Interview","Offer Sent","Enrolled"];

const STAGE_BADGE = {
  "Inquiry":"slate","Application":"blue","Document Verification":"amber",
  "Interview":"purple","Offer Sent":"green","Enrolled":"green"
};

/* Original, non-photographic illustration tiles standing in for
   campus photography — avoids using real student/school photos
   while still giving each institute a visual identity. */
function schoolIllustrationTile(label, hue){
  return `
    <div class="school-photo" style="background:linear-gradient(160deg, ${hue}, #0b1220 140%);">
      <svg viewBox="0 0 120 90" style="position:absolute;inset:0;width:100%;height:100%;opacity:.9;" preserveAspectRatio="xMidYMax slice">
        <rect x="10" y="40" width="100" height="45" fill="rgba(255,255,255,.14)"/>
        <polygon points="6,40 60,18 114,40" fill="rgba(255,255,255,.22)"/>
        <rect x="52" y="55" width="16" height="30" fill="rgba(255,255,255,.28)"/>
        <circle cx="30" cy="78" r="6" fill="rgba(255,255,255,.5)"/>
        <circle cx="90" cy="78" r="6" fill="rgba(255,255,255,.5)"/>
        <circle cx="60" cy="76" r="6" fill="rgba(255,255,255,.5)"/>
      </svg>
      <span>${label}</span>
    </div>
  `;
}

function toggleSidebar(){
  document.getElementById("sidebar").classList.toggle("open");
}

/* Renders a compact marquee ticker from an array of strings */
function fillMarquee(mountId, items){
  const el = document.getElementById(mountId);
  if(!el) return;
  const html = items.map(i => `<span class="marquee__item">${i}</span>`).join("");
  el.innerHTML = html + html; // duplicate for seamless loop
  el.closest(".marquee").querySelector(".marquee__track") || null;
}

function daysAgoLabel(dateStr){
  const then = new Date(dateStr).getTime();
  const now = Date.now();
  const days = Math.floor((now - then) / 86400000);
  if(days <= 0) return "today";
  if(days === 1) return "yesterday";
  return `${days} days ago`;
}