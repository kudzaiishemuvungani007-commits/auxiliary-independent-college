let SB = null;
let CFG = {};
function showGate(gateId) {
  ["loginGate", "setupGate", "adminApp"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
  document.getElementById(gateId)?.classList.remove("hidden");
}
async function requireMfa() {
  const { data: aal } = await SB.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || aal.nextLevel !== "aal2" || aal.currentLevel === "aal2") return true
  const { data: factors } = await SB.auth.mfa.listFactors();
  const factor = factors?.totp?.find(f => f.status === "verified");
  if (!factor) return true;
  const code = prompt("Enter 6-digit MFA code");
  if (!code) return false;
  const { error } = await SB.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
  if (error) { alert("Wrong MFA code"); return false; }
  return true;
}async function checkSession() {
  SB = await window.initSupabase();
  if (!SB) return alert("Supabase connection failed. Check supabase-config.js.");
  const { data: { session } } = await SB.auth.getSession();
  if (!session) return showGate("loginGate");
    if (!(await requireMfa())) { await SB.auth.signOut(); return showGate("loginGate"); }
  const { data: row } = await SB.from("site_config").select("data").eq("id", 1).maybeSingle();
  CFG = row?.data || {};
  if (!CFG.adminConfigured) return showGate("setupGate");
  showGate("adminApp");
  populateAdmin();
}
document.getElementById("adminLoginForm").onsubmit = async (e) => {
  e.preventDefault();
  const userInput = document.getElementById("admUser").value.trim();
  const password = document.getElementById("admPass").value;
  SB = await window.initSupabase();
  const { data: row } = await SB.from("site_config").select("data").eq("id", 1).maybeSingle();
  const savedUser = row?.data?.adminUsername || "admin";
  if (userInput !== savedUser && userInput !== window.ADMIN_EMAIL) return alert("Invalid admin username.");
  const { error } = await SB.auth.signInWithPassword({ email: window.ADMIN_EMAIL, password });
  if (error) return alert("Login failed: " + error.message);
  checkSession();
};
document.getElementById("adminSetupForm").onsubmit = async (e) => {
  e.preventDefault();
  const newUsername = document.getElementById("newAdmUser").value.trim();
  const newPassword = document.getElementById("newAdmPass").value;
  await SB.auth.refreshSession();
  const { error: pwErr } = await SB.auth.updateUser({ password: newPassword });
  if (pwErr && !pwErr.message.toLowerCase().includes("different")) return alert("Password update error: " + pwErr.message + " Log out, log in again, retry.");
  CFG.adminUsername = newUsername;
  CFG.adminConfigured = true;
  const { error: dbErr } = await SB.from("site_config").upsert({ id: 1, data: CFG });
  if (dbErr) return alert("Database save error: " + dbErr.message);
  alert("Security setup complete! Opening dashboard...");
  showGate("adminApp");
  populateAdmin();
};
async function uploadMedia(file, folder) {
  const path = `${folder}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await SB.storage.from("college-media").upload(path, file, { upsert: true });
  if (error) throw error;
  return SB.storage.from("college-media").getPublicUrl(path).data.publicUrl;
}
function populateAdmin() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
  const DEF_O = ["English Language","Mathematics","Combined Sciences","Biology","Chemistry","Physics","Principles of Accounts","Geography","Heritage Studies","Commerce","History","Shona","Business Entrepreneur Skills (BES)","Family and Religious Studies (FRS)","ICT"];
  const DEF_A = ["Accounting","Economics","Business Studies","English Literature","Heritage Studies","Family & Religious Studies (FRS)","History","Sociology","Mathematics","Physics","Chemistry","Biology","Computer Sciences"];
  const DEF_TR = ["Westgate","Greencroft","Sunridge","Bloomingdale","Madokero","Haig Park","Marick Park","Marlborough","Avonlea","Avondale / Mt Pleasant"].map(area => ({ area, price: 0 }));
  const DEF_DATES = [{title:"Term 1 Opening & Registration",date:"12 January 2027"},{title:"June ZIMSEC / Cambridge Exam Entry",date:"March 2027"},{title:"November ZIMSEC Exam Registration",date:"July 2027"},{title:"Holiday Revision Classes (08:00 – 13:00)",date:"School Holidays"}];
  const DEF_FAQS = [{q:"What documents are required for enrollment?",a:"Bring a Birth Certificate or ID, latest school report/result slip, and two passport photos to 19 1st Avenue, Mabelreign."},{q:"Can tuition fees be paid in monthly instalments or ZiG?",a:"Yes. Full-time O-Level ($250/term) and A-Level ($270/term) fees can be paid in 3 monthly instalments of $90/month in USD or ZiG at prevailing rates."},{q:"Are you a registered ZIMSEC Examination Centre?",a:"Yes. Auxiliary Independent College is registered with the Ministry of Primary & Secondary Education and is an official ZIMSEC Centre for June and November sittings."}];
  setVal("cfgTicker", CFG.announcement || "2027 Form 1 – Upper 6 Enrollment & ZIMSEC Registration Open");
  setVal("cfgCdTitle", CFG.countdown?.title || "⏳ 2027 Term 1 Opening & Enrollment Countdown");
  setVal("cfgCdDate", (CFG.countdown?.targetDate || "2027-01-12").slice(0, 10));
  setVal("cfgPhones", CFG.contact?.phoneDisplay || "0774 318 351 / 0716 384 128");
  setVal("cfgWa", CFG.contact?.waNumber || "263774318351");
  setVal("cfgHours", CFG.contact?.hours || "Mon–Fri 07:00–17:00");
  setVal("cfgFb", CFG.contact?.fbUrl || "https://www.facebook.com/search/top?q=Auxiliary%20Academy%20Mabelreign");
  setVal("cfgIg", CFG.contact?.igUrl || "https://www.instagram.com/auxiliary_academy_mabelreign_");
  setVal("feeOTerm", CFG.fees?.oTerm ?? 250);
  setVal("feeATerm", CFG.fees?.aTerm ?? 270);
  setVal("feeMonthly", CFG.fees?.monthly ?? 90);
  setVal("feeNfO", CFG.fees?.nfO ?? 10);
  setVal("feeNfA", CFG.fees?.nfA ?? 20);
  setVal("bursarName", CFG.bursar?.name || "Mrs Katapi");
  setVal("bursarPhone", CFG.bursar?.phone || "+263 78 277 8391");
  setVal("bursarWa", CFG.bursar?.wa || "263782778391");
  setVal("cfgPayMethods", CFG.paymentMethods || "");
  setVal("cfgOSubjects", (CFG.oLevelSubjects?.length ? CFG.oLevelSubjects : DEF_O).join("\n"));
  setVal("cfgASubjects", (CFG.aLevelSubjects?.length ? CFG.aLevelSubjects : DEF_A).join("\n"));
  setVal("cfgTransport", (CFG.transport?.length ? CFG.transport : DEF_TR).map(t => `${t.area} | ${t.price || 0}`).join("\n"));
  setVal("cfgDates", (CFG.dates?.length ? CFG.dates : DEF_DATES).map(d => `${d.title} | ${d.date}`).join("\n"));
  setVal("cfgFaqs", (CFG.faqs?.length ? CFG.faqs : DEF_FAQS).map(f => `${f.q} | ${f.a}`).join("\n"));
  setVal("cfgPrinName", CFG.principalName || "Office of the Director — Mabelreign Campus");
  setVal("cfgPrinTitle", CFG.principalTitle || "MABELREIGN CAMPUS DIRECTOR & ADMINISTRATION");
  setVal("cfgPrinMsg", CFG.principalMessage || "Welcome to Auxiliary Independent College at 19 1st Avenue, Mabelreign. Every learner receives personal mentorship, structured ZIMSEC exam preparation, and strong moral guidance.");
  renderDownloadsList();
  loadAdminCollections();
}async function saveConfig() {
  const lines = id => document.getElementById(id).value.split("\n").map(s => s.trim()).filter(Boolean);
  const val = id => document.getElementById(id).value.trim();
  CFG.announcement = val("cfgTicker");
  CFG.countdown = { title: val("cfgCdTitle"), targetDate: (document.getElementById("cfgCdDate").value || "2027-01-12") + "T07:30:00" };
  CFG.contact = { phoneDisplay: val("cfgPhones"), waNumber: val("cfgWa"), hours: val("cfgHours"), fbUrl: val("cfgFb"), igUrl: val("cfgIg") };
  CFG.fees = { oTerm: Number(document.getElementById("feeOTerm").value), aTerm: Number(document.getElementById("feeATerm").value), monthly: Number(document.getElementById("feeMonthly").value), nfO: Number(document.getElementById("feeNfO").value), nfA: Number(document.getElementById("feeNfA").value) };
  CFG.bursar = { name: val("bursarName"), phone: val("bursarPhone"), wa: val("bursarWa") };
  CFG.paymentMethods = val("cfgPayMethods");
  if (lines("cfgOSubjects").length) CFG.oLevelSubjects = lines("cfgOSubjects");
  if (lines("cfgASubjects").length) CFG.aLevelSubjects = lines("cfgASubjects");
  if (lines("cfgTransport").length) CFG.transport = lines("cfgTransport").map(l => { const [a, p] = l.split("|"); return { area: a.trim(), price: Number(p || 0) }; });
  if (lines("cfgDates").length) CFG.dates = lines("cfgDates").map(l => { const [t, d] = l.split("|"); return { title: t.trim(), date: (d || "").trim() }; });
  if (lines("cfgFaqs").length) CFG.faqs = lines("cfgFaqs").map(l => { const p = l.split("|"); return { q: p[0].trim(), a: p.slice(1).join("|").trim() }; });
  if (val("cfgPrinName")) CFG.principalName = val("cfgPrinName");
  if (val("cfgPrinTitle")) CFG.principalTitle = val("cfgPrinTitle");
  if (val("cfgPrinMsg")) CFG.principalMessage = val("cfgPrinMsg");
  const prinFile = document.getElementById("cfgPrinPhoto").files[0];
  if (prinFile) CFG.principalPhoto = await uploadMedia(prinFile, "staff");
  const { error } = await SB.from("site_config").upsert({ id: 1, data: CFG });
  alert(error ? "Error saving: " + error.message : "✅ Saved & published to live website!");
}
function renderDownloadsList() {
  const list = CFG.downloads || [];
  document.getElementById("adminDownloadsList").innerHTML = list.length ? list.map((d, i) => `
    <div class="admin-row"><div><strong>📄 ${d.title}</strong><br/><small><a href="${d.url}" target="_blank">Preview PDF ↗</a></small></div>
    <button type="button" class="btn-del" onclick="delPdf(${i})">Delete</button></div>`).join("") : "<p class='muted-note'>No PDFs uploaded yet.</p>";
}
window.delPdf = async (idx) => {
  if (!confirm("Delete this PDF?")) return;
  CFG.downloads.splice(idx, 1);
  await SB.from("site_config").upsert({ id: 1, data: CFG });
  renderDownloadsList();
};
async function loadAdminCollections() {
  const [apps, gal, news, rev] = await Promise.all([
    SB.from("applications").select("*").order("created_at", { ascending: false }),
    SB.from("gallery_items").select("*").order("sort_order", { ascending: true }),
    SB.from("news_items").select("*").order("created_at", { ascending: false }),
    SB.from("testimonials").select("*").order("created_at", { ascending: false })
  ]);
  document.getElementById("adminAppsList").innerHTML = (apps.data || []).length ? apps.data.map(a => `
    <div class="admin-row"><div><strong>${a.ref_code} — ${a.student_name}</strong> (${a.form_track})<br/>
    <small>Guardian: ${a.guardian_name} (${a.guardian_phone}) • Suburb: ${a.suburb} • ${a.fee_estimate}</small><br/>
    <small>Subjects: ${a.subjects}</small></div>
    <div><select onchange="updateAppStatus('${a.id}', this.value)" style="padding:6px;border-radius:6px;font-weight:700;margin-right:6px;">
      <option ${(a.status || "").startsWith("Received") ? "selected" : ""}>Received — Pending Review</option>
      <option ${(a.status || "").startsWith("Under Review") ? "selected" : ""}>Under Review — Admissions Office</option>
      <option ${(a.status || "").startsWith("Accepted") ? "selected" : ""}>Accepted — Ready for Orientation</option>
    </select><a target="_blank" rel="noopener" style="display:inline-block;margin:0 6px;padding:7px 10px;background:#25d366;color:#fff;border-radius:6px;text-decoration:none;font-weight:700" href="https://wa.me/${String(a.guardian_phone||'').replace(/\D/g,'').replace(/^0/,'263')}?text=${encodeURIComponent(`Hello ${a.guardian_name}, this is Auxiliary Academy. Application ${a.ref_code} for ${a.student_name} status: ${a.status||'Received - Pending Review'}. Please contact us for the next steps.`)}">WhatsApp Parent</a><button type="button" class="btn-del" onclick="delItem('applications','${a.id}')">Delete</button></div></div>`).join("") : "<p class='muted-note'>No online applications submitted yet.</p>";
  document.getElementById("adminGalleryList").innerHTML = (gal.data || []).length ? gal.data.map(g => `
    <div class="admin-row"><img src="${g.image_url}" alt=""/><div><strong>${g.title}</strong> (${g.category || "Classrooms & Labs"})<br/><small>${g.caption || ""}</small></div>
    <button type="button" class="btn-del" onclick="delItem('gallery_items','${g.id}')">Delete</button></div>`).join("") : "<p class='muted-note'>No gallery photos uploaded yet. Homepage shows crest placeholder.</p>";
  document.getElementById("adminNewsList").innerHTML = (news.data || []).length ? news.data.map(n => `
    <div class="admin-row"><div><strong>${n.title}</strong> (${n.event_date || ""})<br/><small>${n.body}</small></div>
    <button type="button" class="btn-del" onclick="delItem('news_items','${n.id}')">Delete</button></div>`).join("") : "<p class='muted-note'>No news published yet.</p>";
  document.getElementById("adminReviewsList").innerHTML = (rev.data || []).length ? rev.data.map(r => `
    <div class="admin-row"><div><strong>${r.name}</strong> (${r.role} • ${r.suburb}) — ${r.approved ? "✅ Live" : "⏳ Pending"}<br/><small>${r.message}</small></div>
    <div>${!r.approved ? `<button type="button" class="btn-ok" onclick="approveRev('${r.id}')">Approve</button>` : ""}
    <button type="button" class="btn-del" onclick="delItem('testimonials','${r.id}')">Delete</button></div></div>`).join("") : "<p class='muted-note'>No parent feedback submitted yet.</p>";
}
window.updateAppStatus = async (id, status) => {
  const { error } = await SB.from("applications").update({ status }).eq("id", id);
  alert(error ? "Error: " + error.message : "✅ Application status updated to: " + status);
};
window.delItem = async (table, id) => { if (confirm("Delete this item?")) { await SB.from(table).delete().eq("id", id); loadAdminCollections(); } };
window.approveRev = async (id) => { await SB.from("testimonials").update({ approved: true }).eq("id", id); loadAdminCollections(); };
document.getElementById("pdfUploadForm").onsubmit = async (e) => {
  e.preventDefault();
  const url = await uploadMedia(document.getElementById("pdfFile").files[0], "docs");
  CFG.downloads = CFG.downloads || [];
  CFG.downloads.push({ title: document.getElementById("pdfTitle").value.trim(), url });
  await SB.from("site_config").upsert({ id: 1, data: CFG });
  e.target.reset();
  renderDownloadsList();
  alert("✅ PDF uploaded to Official College Downloads!");
};
document.getElementById("galleryUploadForm").onsubmit = async (e) => {
  e.preventDefault();
  const url = await uploadMedia(document.getElementById("galFile").files[0], "gallery");
  await SB.from("gallery_items").insert([{ title: document.getElementById("galTitle").value.trim(), category: document.getElementById("galCategory").value, caption: document.getElementById("galCaption").value.trim(), image_url: url }]);
  e.target.reset();
  loadAdminCollections();
};
document.getElementById("newsForm").onsubmit = async (e) => {
  e.preventDefault();
  const file = document.getElementById("newsPhoto").files[0];
  const url = file ? await uploadMedia(file, "news") : "";
  await SB.from("news_items").insert([{ title: document.getElementById("newsTitle").value.trim(), event_date: document.getElementById("newsDate").value.trim(), body: document.getElementById("newsBody").value.trim(), image_url: url }]);
  e.target.reset();
  loadAdminCollections();
};
document.querySelectorAll(".save-cfg-btn").forEach(b => b.onclick = saveConfig);
document.querySelectorAll(".atab").forEach(t => t.onclick = () => {
  document.querySelectorAll(".atab, .apane").forEach(el => el.classList.remove("active"));
  t.classList.add("active");
  document.getElementById(t.dataset.pane).classList.add("active");
});
document.getElementById("logoutBtn").onclick = async () => { await SB.auth.signOut(); checkSession(); };
checkSession();
let mfaFactorId = "";
document.getElementById("mfaEnrollBtn").onclick = async () => {
  const { data, error } = await SB.auth.mfa.enroll({ factorType: "totp" });
  if (error) { document.getElementById("mfaMsg").textContent = error.message; return; }
  mfaFactorId = data.id;
  document.getElementById("mfaQr").innerHTML = `<img src="${data.totp.qr_code}" width="200"><p>${data.totp.secret}</p>`;
  document.getElementById("mfaMsg").textContent = "Scan QR, then enter code";
};
document.getElementById("mfaVerifyBtn").onclick = async () => {
  const code = document.getElementById("mfaCode").value.trim();
  const { data: c, error: e1 } = await SB.auth.mfa.challenge({ factorId: mfaFactorId });
  if (e1) { document.getElementById("mfaMsg").textContent = e1.message; return; }
  const { error } = await SB.auth.mfa.verify({ factorId: mfaFactorId, challengeId: c.id, code });
  document.getElementById("mfaMsg").textContent = error ? error.message : "✅ MFA enabled!";
};