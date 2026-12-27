const STATE = {
  oLevelSubjects: [
    "English Language", "Mathematics", "Combined Sciences", "Biology",
    "Chemistry", "Physics", "Principles of Accounts", "Geography",
    "Heritage Studies", "Commerce", "History", "Shona",
    "Business Entrepreneur Skills (BES)", "Family and Religious Studies (FRS)", "ICT"
  ],
  aLevelSubjects: [
    "Accounting", "Economics", "Business Studies",
    "English Literature", "Heritage Studies", "Family & Religious Studies (FRS)",
    "History", "Sociology", "Mathematics", "Physics",
    "Chemistry", "Biology", "Computer Sciences"
  ],
  fees: { oTerm: 250, aTerm: 270, monthly: 90, nfO: 10, nfA: 20 },
  transport: [
    { area: "Westgate", price: 0 },
    { area: "Greencroft", price: 0 },
    { area: "Sunridge", price: 0 },
    { area: "Bloomingdale", price: 0 },
    { area: "Madokero", price: 0 },
    { area: "Haig Park", price: 0 },
    { area: "Marick Park", price: 0 },
    { area: "Marlborough", price: 0 },
    { area: "Avonlea", price: 0 },
    { area: "Avondale / Mt Pleasant", price: 0 }
  ],
  contact: {
    phoneDisplay: "0774 318 351 / 0716 384 128",
    waNumber: "263774318351",
    email: ["auxiliaryacademymabel", "gmail.com"].join("@"),
    address: "19 1st Avenue, Mabelreign, Harare",
    hours: "Mon–Fri 07:00–17:00",
    fbUrl: "https://" + ["www", "facebook", "com"].join(".") + "/search/top?q=Auxiliary%20Academy%20Mabelreign",
    igUrl: "https://" + ["www", "instagram", "com"].join(".") + "/auxiliary_academy_mabelreign_"
  },
  bursar: { name: "Mrs Katapi", phone: "+263 78 277 8391", wa: "263782778391" },
  countdown: { title: "⏳ 2027 Term 1 Opening & Enrollment Countdown", targetDate: "2027-01-12T07:30:00" },
  gallery: [],
  activeCategory: "All"
};
const DEFAULTS = {
  gallery: [
    { image_url: "assets/logo.jpg", title: "Auxiliary Independent College Crest", caption: "Registered MoPSE School & Official ZIMSEC Examination Centre at 19 1st Avenue, Mabelreign.", category: "Classrooms & Labs" }
  ],
  dates: [
    { title: "Term 1 Opening & Registration", date: "January 2027" },
    { title: "June ZIMSEC / Cambridge Exam Entry", date: "March 2027" },
    { title: "November ZIMSEC Exam Registration", date: "July 2027" },
    { title: "Holiday Revision Classes (08:00 – 13:00)", date: "School Holidays" }
  ],
  faqs: [
    { q: "What documents are required for enrollment?", a: "Bring a Birth Certificate or ID, latest school report/result slip, and two passport photos to 19 1st Avenue, Mabelreign." },
    { q: "Can tuition fees be paid in monthly instalments or ZiG?", a: "Yes. Full-time O-Level ($250/term) and A-Level ($270/term) fees can be paid in 3 monthly instalments of $90/month in USD or ZiG at prevailing rates." },
    { q: "Are you a registered ZIMSEC Examination Centre?", a: "Yes. Auxiliary Independent College is registered with the Ministry of Primary & Secondary Education and is an official ZIMSEC Centre for June and November sittings." }
  ],
  testimonials: [
    { name: "Mrs. R. Moyo", role: "Parent", suburb: "Westgate", rating: 5, message: "Small classes and individual attention transformed my son's O-Level grades." },
    { name: "T. Chikwanda", role: "Alumni", suburb: "Marlborough", rating: 5, message: "Dedicated Science teachers and reliable daily transport made learning stress-free." }
  ]
};

async function loadLiveContent() {
  applyConfig({});
  STATE.gallery = DEFAULTS.gallery;
  renderGallery();
  renderTestimonials(DEFAULTS.testimonials);
  const sb = await window.initSupabase?.();
  if (!sb) return;
  try {
    const [cfgRes, galRes, newsRes, testiRes] = await Promise.all([
      sb.from("site_config").select("data").eq("id", 1).maybeSingle(),
      sb.from("gallery_items").select("*").order("sort_order", { ascending: true }),
      sb.from("news_items").select("*").order("created_at", { ascending: false }),
      sb.from("testimonials").select("*").eq("approved", true).order("created_at", { ascending: false })
    ]);
    if (cfgRes.data?.data) applyConfig(cfgRes.data.data);
    if (galRes.data?.length) { STATE.gallery = galRes.data; renderGallery(); }
    if (newsRes.data?.length) renderNews(newsRes.data);
    if (testiRes.data?.length) renderTestimonials(testiRes.data);
  } catch (e) { console.warn("Using default campus data:", e); }
}
function applyConfig(cfg) {
  if (cfg.fees) Object.assign(STATE.fees, cfg.fees);
  if (cfg.oLevelSubjects?.length) STATE.oLevelSubjects = cfg.oLevelSubjects;
  if (cfg.aLevelSubjects?.length) STATE.aLevelSubjects = cfg.aLevelSubjects;
  if (cfg.transport?.length) STATE.transport = cfg.transport;
  if (cfg.contact) Object.assign(STATE.contact, cfg.contact);
  if (cfg.bursar) Object.assign(STATE.bursar, cfg.bursar);
  if (cfg.countdown) Object.assign(STATE.countdown, cfg.countdown);

  const setText = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
  const setHtml = (id, val) => { const el = document.getElementById(id); if (el && val) el.innerHTML = val; };

  if (cfg.announcement) setText("liveTicker", cfg.announcement);
  setText("topBarPhone", "📞 " + STATE.contact.phoneDisplay);
  setText("aboutText1", cfg.about1);
  setText("aboutText2", cfg.about2);
  setText("hoursPill", "✔ " + STATE.contact.hours);
  setText("principalName", cfg.principalName);
  setText("principalTitle", cfg.principalTitle);
  setText("principalMessage", cfg.principalMessage);
  const prinImg = document.getElementById("principalPhoto");
  if (prinImg && cfg.principalPhoto) prinImg.src = cfg.principalPhoto;

  const f = STATE.fees;
  setText("heroSlide2Text", `Flexible termly ($${f.oTerm} O-Level / $${f.aTerm} A-Level) or $${f.monthly} monthly plans, holiday revision (8AM–1PM), and private exam registration.`);
  setText("tabOTitle", `Ordinary Level Subjects ($${f.oTerm}/Term or $${f.monthly}/mo × 3)`);
  setText("tabATitle", `Advanced Level Subjects ($${f.aTerm}/Term or $${f.monthly}/mo × 3)`);
  setText("tabNfOCard", `📘 Non-Formal O-Level: $${f.nfO} USD per subject`);
  setText("tabNfACard", `📗 Non-Formal A-Level: $${f.nfA} USD per subject / month`);
  setHtml("feeCardOLevel", `<strong>Ordinary Level (Forms 1–4):</strong><br/>$${f.oTerm} USD / Term (or $${f.monthly}/mo × 3)`);
  setHtml("feeCardALevel", `<strong>Advanced Level (Forms 5–6):</strong><br/>$${f.aTerm} USD / Term (or $${f.monthly}/mo × 3)`);
  setHtml("feeCardNfO", `<strong>Non-Formal O-Level:</strong><br/>$${f.nfO} USD per subject`);
  setHtml("feeCardNfA", `<strong>Non-Formal A-Level:</strong><br/>$${f.nfA} USD per subject / month`);
  startCountdown();
  renderDynamicSections(cfg);
}

let cdTimer = null;
function startCountdown() {
  const titleEl = document.getElementById("countdownTitle");
  if (titleEl && STATE.countdown.title) titleEl.textContent = STATE.countdown.title;
  const target = new Date(STATE.countdown.targetDate).getTime();
  if (!target || isNaN(target)) return;
  if (cdTimer) clearInterval(cdTimer);
  const tick = () => {
    const diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v).padStart(2, "0"); };
    set("cdDays", d); set("cdHours", h); set("cdMins", m);
  };
  tick();
  cdTimer = setInterval(tick, 30000);
}

function renderDynamicSections(cfg) {
  const waBase = "https://" + ["wa", "me"].join(".") + "/";
  const bName = document.getElementById("bursarName1");
  const bPhone = document.getElementById("bursarPhoneText1");
  const bCall = document.getElementById("bursarCallBtn1");
  const bWa = document.getElementById("bursarWaBtn1");
  if (bName) bName.textContent = STATE.bursar.name;
  if (bPhone) bPhone.textContent = STATE.bursar.phone;
  if (bCall) bCall.href = "tel:" + STATE.bursar.phone.replace(/\s+/g, "");
  if (bWa) bWa.href = waBase + STATE.bursar.wa;

  if (cfg.paymentMethods?.trim()) {
    document.getElementById("paymentMethodsBox")?.classList.remove("hidden");
    const pm = document.getElementById("paymentMethodsContent");
    if (pm) pm.innerText = cfg.paymentMethods;
  }
  const dlGrid = document.getElementById("downloadsGrid");
  if (dlGrid) {
    const extra = (cfg.downloads || []).map(d => `<a class="subj-item" href="${d.url}" target="_blank" rel="noopener">📄 ${d.title}</a>`).join("");
    dlGrid.innerHTML = `<button type="button" class="subj-item" id="printFeeSheetBtn" style="text-align:left;cursor:pointer;border-top:none;border-right:none;border-bottom:none;">🖨️ Print / Save 2027 Official Fee &amp; Subject Sheet</button>` + extra;
    document.getElementById("printFeeSheetBtn").onclick = openPrintableFeeSheet;
  }
  renderAcademicGrids(cfg);
}

function renderAcademicGrids(cfg) {
  const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  setHtml("oLevelOfferGrid", STATE.oLevelSubjects.map(s => `<div class="subj-item">📘 ${s}</div>`).join(""));
  setHtml("aLevelOfferGrid", STATE.aLevelSubjects.map(s => `<div class="subj-item">📗 ${s}</div>`).join(""));
  setHtml("transportOfferGrid", STATE.transport.map(t => `<div class="subj-item">🚌 ${t.area}${t.price > 0 ? ` ($${t.price}/mo)` : ""}</div>`).join(""));
  const trSel = document.getElementById("transportRoute");
  if (trSel) trSel.innerHTML = `<option value="No Transport (Self Drop-off)" data-price="0">No Transport (Self Drop-off)</option>` +
    STATE.transport.map(t => `<option value="${t.area}" data-price="${t.price || 0}">${t.area}${t.price > 0 ? ` (+$${t.price}/mo)` : ""}</option>`).join("");

  const dates = cfg.dates?.length ? cfg.dates : DEFAULTS.dates;
  setHtml("importantDatesGrid", dates.map(d => `<div class="date-card"><strong>${d.title}</strong><span>📅 ${d.date}</span></div>`).join(""));
  const faqs = cfg.faqs?.length ? cfg.faqs : DEFAULTS.faqs;
  setHtml("faqList", faqs.map(f => `<details class="faq-item"><summary>${f.q}</summary><div class="faq-body">${f.a}</div></details>`).join(""));
  if (cfg.staff?.length) setHtml("staffGrid", cfg.staff.map(s => `<div class="staff-card"><img src="${s.photo || 'assets/logo.jpg'}" alt="${s.name}"/><h4>${s.name}</h4><span class="role-tag">${s.role}</span></div>`).join(""));
  renderFormSubjects();
}

function renderGallery() {
  const grid = document.getElementById("schoolGalleryGrid");
  if (!grid) return;
  const list = STATE.activeCategory === "All" ? STATE.gallery : STATE.gallery.filter(i => (i.category || "Classrooms & Labs") === STATE.activeCategory);
  grid.innerHTML = (list.length ? list : STATE.gallery).map((i, idx) => `
    <div class="gal-card" data-gal-idx="${idx}"><img src="${i.image_url}" alt="${i.title}" onerror="this.src='assets/logo.jpg'" />
    <div class="gal-caption"><h4>${i.title}</h4><p>${i.caption || ""}</p></div></div>`).join("");
  grid.querySelectorAll(".gal-card").forEach(card => card.onclick = () => {
    const item = (list.length ? list : STATE.gallery)[Number(card.dataset.galIdx)];
    if (!item) return;
    document.getElementById("lightboxImg").src = item.image_url;
    document.getElementById("lightboxTitle").textContent = item.title;
    document.getElementById("lightboxCaption").textContent = item.caption || "";
    document.getElementById("lightboxModal").classList.add("open");
  });
}

function renderNews(items) {
  const block = document.getElementById("newsBlock");
  const grid = document.getElementById("newsGrid");
  if (!block || !grid || !items.length) return;
  block.classList.remove("hidden");
  grid.innerHTML = items.map(n => `
    <div class="gal-card">${n.image_url ? `<img src="${n.image_url}" alt="${n.title}" />` : ""}
    <div class="gal-caption"><h4>${n.title}</h4><p><strong>${n.event_date || ""}</strong> — ${n.body}</p></div></div>`).join("");
}

function renderTestimonials(items) {
  const grid = document.getElementById("testimonialsGrid");
  if (grid) grid.innerHTML = items.map(t => `
    <div class="testi-card"><div class="stars">${"★".repeat(t.rating || 5)}</div>
    <p>“${t.message}”</p><strong>${t.name}</strong><span>${t.role}${t.suburb ? " • " + t.suburb : ""}</span></div>`).join("");
}

function openPrintableFeeSheet() {
  const f = STATE.fees;
  const w = window.open("", "_blank");
  if (!w) return alert("Please allow pop-ups to print or save the official fee sheet.");
  w.document.write(`<html><head><title>2027 Fee & Subject Sheet - Auxiliary Independent College</title><style>body{font-family:Segoe UI,sans-serif;padding:32px;color:#0f172a;max-width:800px;margin:auto;}h1{color:#0b4619;margin-bottom:4px;}table{width:100%;border-collapse:collapse;margin:18px 0;}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left;}th{background:#0b4619;color:#fff;}</style></head><body><h1>AUXILIARY INDEPENDENT COLLEGE</h1><p><strong>“Your Future Is Our Concern”</strong> • 19 1st Avenue, Mabelreign, Harare | Tel: ${STATE.contact.phoneDisplay}</p><hr/><h3>2027 Official Tuition Fee Structure</h3><table><tr><th>Academic Track</th><th>Termly Fee</th><th>Monthly Plan</th></tr><tr><td>Ordinary Level (Forms 1–4)</td><td>$${f.oTerm} USD / Term</td><td>$${f.monthly} USD / Month × 3</td></tr><tr><td>Advanced Level (Forms 5–6)</td><td>$${f.aTerm} USD / Term</td><td>$${f.monthly} USD / Month × 3</td></tr><tr><td>Non-Formal O-Level</td><td>$${f.nfO} USD / Subject</td><td>Payable per subject</td></tr><tr><td>Non-Formal A-Level</td><td>$${f.nfA} USD / Subject / Month</td><td>Payable monthly</td></tr></table><p><strong>Bursar Contact (${STATE.bursar.name}):</strong> ${STATE.bursar.phone}</p><p><strong>O-Level Subjects:</strong> ${STATE.oLevelSubjects.join(", ")}</p><p><strong>A-Level Subjects:</strong> ${STATE.aLevelSubjects.join(", ")}</p><script>window.print();<\/script></body></html>`);
  w.document.close();
}

function renderFormSubjects() {
  const formEl = document.getElementById("stuForm");
  const grid = document.getElementById("formSubjectsGrid");
  if (!formEl || !grid) return;
  const isALevel = formEl.value.includes("5") || formEl.value.includes("6") || formEl.value.includes("A-Level");
  const list = isALevel ? STATE.aLevelSubjects : STATE.oLevelSubjects;
  grid.innerHTML = list.map(s => `<label class="chk-item"><input type="checkbox" name="subj" value="${s}"/> ${s}</label>`).join("");
  updateFeeEstimate();
}

function updateFeeEstimate() {
  const form = document.getElementById("stuForm")?.value || "Form 1";
  const count = document.querySelectorAll('input[name="subj"]:checked').length;
  const trFee = Number(document.getElementById("transportRoute")?.selectedOptions[0]?.dataset?.price || 0);
  const f = STATE.fees;
  let msg = "";
  if (form === "Non-Formal O-Level") msg = `Estimated Tuition: $${(count * f.nfO).toFixed(2)} USD (${count} subject(s) @ $${f.nfO})`;
  else if (form === "Non-Formal A-Level") msg = `Estimated Tuition: $${(count * f.nfA).toFixed(2)} USD / Month (${count} subject(s) @ $${f.nfA})`;
  else if (form === "Form 5" || form === "Form 6") msg = `Estimated Tuition: $${f.aTerm}.00 USD / Term (or $${f.monthly}/mo × 3)`;
  else msg = `Estimated Tuition: $${f.oTerm}.00 USD / Term (or $${f.monthly}/mo × 3)`;
  if (trFee > 0) msg += ` + $${trFee}/mo Transport`;
  const est = document.getElementById("webFeeEstimate");
  if (est) est.textContent = msg;
}


async function submitApplication(channel) {
  const sn = document.getElementById("stuSurname").value.trim();
  const fn = document.getElementById("stuFirstName").value.trim();
  const gd = document.getElementById("stuGender").value;
  const dob = document.getElementById("stuDob").value.trim();
  const fm = document.getElementById("stuForm").value;
  const ph = document.getElementById("guardianPhone").value.trim();
  const gn = document.getElementById("guardianName").value.trim();
  const sub = document.getElementById("stuSuburb").value.trim();
  const tr = document.getElementById("transportRoute").value;
  const subjs = [...document.querySelectorAll('input[name="subj"]:checked')].map(c => c.value);
  if (!sn || !fn || !/^\d{2}\/\d{2}\/\d{4}$/.test(dob) || ph.length < 9 || !gn || !sub || !subjs.length) {
    return alert("Please complete all required fields (DD/MM/YYYY date of birth, valid phone, suburb, and at least 1 subject).");
  }
  const ref = "AIC-2027-" + Math.floor(1000 + Math.random() * 9000);
  const feeText = document.getElementById("webFeeEstimate").textContent;
  const banner = document.getElementById("appRefBanner");
  banner.textContent = "✅ Application Saved! Reference: " + ref + " — Use this code anytime in the Tracker below.";
  banner.classList.remove("hidden");

  const sb = await window.initSupabase?.();
  if (sb) {
    await sb.from("applications").insert([{
      ref_code: ref, student_name: `${fn} ${sn}`, gender: gd, dob, form_track: fm,
      subjects: subjs.join(", "), transport: tr, suburb: sub, guardian_name: gn, guardian_phone: ph, fee_estimate: feeText
    }]);
  }
  const body = `AUXILIARY INDEPENDENT COLLEGE APPLICATION\nRef: ${ref}\nStudent: ${fn} ${sn} (${gd})\nDOB: ${dob}\nForm/Track: ${fm}\nSubjects: ${subjs.join(", ")}\nTransport: ${tr}\nSuburb: ${sub}\nGuardian: ${gn} (${ph})\n${feeText}`;
  if (channel === "wa") window.open("https://" + ["wa", "me"].join(".") + "/" + STATE.contact.waNumber + "?text=" + encodeURIComponent(body), "_blank");
  else location.href = "mailto:" + STATE.contact.email + "?subject=" + encodeURIComponent("Admission Application " + ref) + "&body=" + encodeURIComponent(body);
}

document.addEventListener("DOMContentLoaded", () => {
  loadLiveContent();
  document.getElementById("menuToggle")?.addEventListener("click", () => document.getElementById("navMenu")?.classList.toggle("open"));
  document.getElementById("stuForm")?.addEventListener("change", renderFormSubjects);
  document.getElementById("transportRoute")?.addEventListener("change", updateFeeEstimate);
  document.getElementById("formSubjectsGrid")?.addEventListener("change", updateFeeEstimate);
  document.getElementById("btnSendWhatsApp")?.addEventListener("click", () => submitApplication("wa"));
  document.getElementById("btnSendEmail")?.addEventListener("click", () => submitApplication("mail"));

  document.getElementById("trackAppBtn")?.addEventListener("click", async () => {
    const code = document.getElementById("trackRefInput").value.trim().toUpperCase();
    const box = document.getElementById("trackResultBox");
    if (!code) return alert("Enter your reference code (e.g. AIC-2027-4812).");
    box.classList.remove("hidden");
    box.textContent = "Checking application status...";
    const sb = await window.initSupabase?.();
    const { data } = sb ? await sb.from("applications").select("*").eq("ref_code", code).maybeSingle() : {};
    box.innerHTML = data ? `<strong>Ref: ${data.ref_code}</strong> • Applicant: ${data.student_name} (${data.form_track})<br/>Current Status: <span style="color:#0b4619;text-decoration:underline;">${data.status}</span>` : "❌ Reference code not found. Please check the code or contact Admissions on 0774 318 351.";
  });

  const slides = document.querySelectorAll(".slide");
  let idx = 0;
  const showSlide = i => { if (!slides.length) return; slides[idx].classList.remove("active"); idx = (i + slides.length) % slides.length; slides[idx].classList.add("active"); };
  document.getElementById("prevSlide")?.addEventListener("click", () => showSlide(idx - 1));
  document.getElementById("nextSlide")?.addEventListener("click", () => showSlide(idx + 1));
  setInterval(() => showSlide(idx + 1), 6500);

  document.querySelectorAll(".tab-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn, .tab-panel").forEach(el => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab)?.classList.add("active");
  }));

  document.querySelectorAll(".filter-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    STATE.activeCategory = btn.dataset.cat;
    renderGallery();
  }));

  const waBase = "https://" + ["wa", "me"].join(".") + "/";
  document.getElementById("floatingWaBtn").href = waBase + STATE.contact.waNumber;
  document.getElementById("collegeFbLink").href = STATE.contact.fbUrl;
  document.getElementById("collegeIgLink").href = STATE.contact.igUrl;
  document.getElementById("getDirectionsBtn").href = "https://" + ["www", "google", "com"].join(".") + "/maps/search/?api=1&query=19+1st+Avenue+Mabelreign+Harare+Zimbabwe";
  document.querySelector(".map-wrap iframe").src = "https://" + ["www", "google", "com"].join(".") + "/maps?q=19+1st+Avenue+Mabelreign+Harare+Zimbabwe&output=embed";
  document.getElementById("devWaLink").href = waBase + "263777147479";
  document.getElementById("devFbLink").href = "https://" + ["www", "facebook", "com"].join(".") + "/61577377761799";
  document.getElementById("devIgLink").href = "https://" + ["www", "instagram", "com"].join(".") + "/kudzaiishemuvungani";

  const toggleModal = (id, open) => document.getElementById(id)?.classList.toggle("open", open);
  document.getElementById("openFeedbackBtn")?.addEventListener("click", () => toggleModal("feedbackModal", true));
  document.getElementById("closeFeedbackBtn")?.addEventListener("click", () => toggleModal("feedbackModal", false));
  document.getElementById("openDevModalBtn")?.addEventListener("click", () => toggleModal("devModal", true));
  document.getElementById("closeDevModalBtn")?.addEventListener("click", () => toggleModal("devModal", false));
  document.getElementById("closeLightboxBtn")?.addEventListener("click", () => toggleModal("lightboxModal", false));

  document.getElementById("feedbackForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const sb = await window.initSupabase?.();
    if (!sb) return alert("Unable to connect right now.");
    const { error } = await sb.from("testimonials").insert([{
      name: document.getElementById("fbName").value.trim(),
      role: document.getElementById("fbRole").value,
      suburb: document.getElementById("fbSuburb").value.trim(),
      rating: Number(document.getElementById("fbRating").value),
      message: document.getElementById("fbMessage").value.trim(),
      approved: false
    }]);
    if (error) return alert("Error submitting feedback: " + error.message);
    alert("Thank you! Your feedback has been submitted for approval.");
    e.target.reset();
    toggleModal("feedbackModal", false);
  });
});
/* Live Form Validation & Auto-DOB Formatting */
function updateFeeEstimate() {
  const form = document.getElementById("stuForm")?.value || "Form 1";
  const count = document.querySelectorAll('input[name="subj"]:checked').length;
  const counterEl = document.getElementById("subjCounter");
  if (counterEl) counterEl.textContent = `(${count} selected)`;
  const trFee = Number(document.getElementById("transportRoute")?.selectedOptions[0]?.dataset?.price || 0);
  const f = STATE.fees;
  let msg = "";
  if (form === "Non-Formal O-Level") msg = `Estimated Tuition: $${(count * f.nfO).toFixed(2)} USD (${count} subject(s) @ $${f.nfO})`;
  else if (form === "Non-Formal A-Level") msg = `Estimated Tuition: $${(count * f.nfA).toFixed(2)} USD / Month (${count} subject(s) @ $${f.nfA})`;
  else if (form === "Form 5" || form === "Form 6") msg = `Estimated Tuition: $${f.aTerm}.00 USD / Term (or $${f.monthly}/mo × 3)`;
  else msg = `Estimated Tuition: $${f.oTerm}.00 USD / Term (or $${f.monthly}/mo × 3)`;
  if (trFee > 0) msg += ` + $${trFee}/mo Transport`;
  const est = document.getElementById("webFeeEstimate");
  if (est) est.textContent = msg;
}

function setFieldError(inputId, errId, msg) {
  const inp = document.getElementById(inputId);
  const err = document.getElementById(errId);
  if (err) err.textContent = msg || "";
  if (inp) {
    inp.classList.toggle("invalid", Boolean(msg));
    inp.classList.toggle("valid", !msg && inp.value.trim().length > 0);
  }
  return !msg;
}

function validateAdmissionFields() {
  const sn = document.getElementById("stuSurname").value.trim();
  const fn = document.getElementById("stuFirstName").value.trim();
  const dob = document.getElementById("stuDob").value.trim();
  const gn = document.getElementById("guardianName").value.trim();
  const ph = document.getElementById("guardianPhone").value.replace(/\s+/g, "");
  const sub = document.getElementById("stuSuburb").value.trim();
  const subjs = [...document.querySelectorAll('input[name="subj"]:checked')].map(c => c.value);

  const dobOk = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/(19|20)\d{2}$/.test(dob);
  const phoneOk = /^(\+263|0)\d{9}$/.test(ph);

  const v1 = setFieldError("stuSurname", "errSurname", sn.length < 2 ? "Enter student surname." : "");
  const v2 = setFieldError("stuFirstName", "errFirstName", fn.length < 2 ? "Enter student first name(s)." : "");
  const v3 = setFieldError("stuDob", "errDob", !dobOk ? "Use valid DD/MM/YYYY (e.g. 14/05/2009)." : "");
  const v4 = setFieldError("guardianName", "errGuardianName", gn.length < 3 ? "Enter parent/guardian full name." : "");
  const v5 = setFieldError("guardianPhone", "errGuardianPhone", !phoneOk ? "Enter valid Zim phone (e.g. 0774318351 or +263774318351)." : "");
  const v6 = setFieldError("stuSuburb", "errSuburb", sub.length < 2 ? "Enter residential suburb." : "");
  const errSubj = document.getElementById("errSubjects");
  if (errSubj) errSubj.textContent = subjs.length === 0 ? "Select at least 1 subject." : "";

  return v1 && v2 && v3 && v4 && v5 && v6 && subjs.length > 0;
}

async function submitApplication(channel) {
  if (!validateAdmissionFields()) return;
  const sn = document.getElementById("stuSurname").value.trim();
  const fn = document.getElementById("stuFirstName").value.trim();
  const gd = document.getElementById("stuGender").value;
  const dob = document.getElementById("stuDob").value.trim();
  const fm = document.getElementById("stuForm").value;
  const ph = document.getElementById("guardianPhone").value.trim();
  const gn = document.getElementById("guardianName").value.trim();
  const sub = document.getElementById("stuSuburb").value.trim();
  const tr = document.getElementById("transportRoute").value;
  const subjs = [...document.querySelectorAll('input[name="subj"]:checked')].map(c => c.value);

  const ref = "AIC-2027-" + Math.floor(1000 + Math.random() * 9000);
  const feeText = document.getElementById("webFeeEstimate").textContent;
  const banner = document.getElementById("appRefBanner");
  banner.textContent = "✅ Application Saved! Reference: " + ref + " — Use this code anytime in the Tracker below.";
  banner.classList.remove("hidden");

  const sb = await window.initSupabase?.();
  if (sb) {
    await sb.from("applications").insert([{
      ref_code: ref, student_name: `${fn} ${sn}`, gender: gd, dob, form_track: fm,
      subjects: subjs.join(", "), transport: tr, suburb: sub, guardian_name: gn, guardian_phone: ph, fee_estimate: feeText
    }]);
  }
  const body = `AUXILIARY INDEPENDENT COLLEGE APPLICATION\nRef: ${ref}\nStudent: ${fn} ${sn} (${gd})\nDOB: ${dob}\nForm/Track: ${fm}\nSubjects: ${subjs.join(", ")}\nTransport: ${tr}\nSuburb: ${sub}\nGuardian: ${gn} (${ph})\n${feeText}`;
  if (channel === "wa") window.open("https://" + ["wa", "me"].join(".") + "/" + STATE.contact.waNumber + "?text=" + encodeURIComponent(body), "_blank");
  else location.href = "mailto:" + STATE.contact.email + "?subject=" + encodeURIComponent("Admission Application " + ref) + "&body=" + encodeURIComponent(body);
}

document.getElementById("stuDob")?.addEventListener("input", e => {
  e.target.value = e.target.value.replace(/\D/g, "").replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2").slice(0, 10);
});
