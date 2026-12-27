let SB = null;
let CFG = {};

function showGate(gateId) {
  ["loginGate", "setupGate", "adminApp"].forEach(id => document.getElementById(id)?.classList.add("hidden"));
  document.getElementById(gateId)?.classList.remove("hidden");
}

async function checkSession() {
  SB = await window.initSupabase();
  if (!SB) return alert("Supabase connection failed. Check supabase-config.js.");
  const { data: { session } } = await SB.auth.getSession();
  if (!session) return showGate("loginGate");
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
  const { error: pwErr } = await SB.auth.updateUser({ password: newPassword });
  if (pwErr) return alert("Password update error: " + pwErr.message);
  CFG.adminUsername = newUsername;
  CFG.adminConfigured = true;
  await SB.from("site_config").upsert({ id: 1, data: CFG });
  alert("Security setup saved! Remember your new username (" + newUsername + ") and password.");
  checkSession();
};

async function uploadMedia(file, folder) {
  const path = `${folder}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await SB.storage.from("college-media").upload(path, file, { upsert: true });
  if (error) throw error;
  return SB.storage.from("college-media").getPublicUrl(path).data.publicUrl;
}

function populateAdmin() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
  setVal("cfgTicker", CFG.announcement || "2027 Form 1 – Upper 6 Enrollment & ZIMSEC Registration Open");
  setVal("cfgCdTitle", CFG.countdown?.title || "⏳ 2027 Term 1 Opening & Enrollment Countdown");
  setVal("cfgCdDate", (CFG.countdown?.targetDate || "2027-01-12").slice(0, 10));
  setVal("cfgPhones", CFG.contact?.phoneDisplay || "0774 318 351 / 0716 384 128");
  setVal("cfgWa", CFG.contact?.waNumber || "263774318351");
  setVal("cfgHours", CFG.contact?.hours || "Mon–Fri 07:00–17:00");
  setVal("cfgFb", CFG.contact?.fbUrl || "");
  setVal("cfgIg", CFG.contact?.igUrl || "");
  setVal("feeOTerm", CFG.fees?.oTerm ?? 250);
  setVal("feeATerm", CFG.fees?.aTerm ?? 270);
  setVal("feeMonthly", CFG.fees?.monthly ?? 90);
  setVal("feeNfO", CFG.fees?.nfO ?? 10);
  setVal("feeNfA", CFG.fees?.nfA ?? 20);
  setVal("bursarName", CFG.bursar?.name || "Mrs Katapi");
  setVal("bursarPhone", CFG.bursar?.phone || "+263 78 277 8391");
  setVal("bursarWa", CFG.bursar?.wa || "263782778391");
  setVal("cfgPayMethods", CFG.paymentMethods || "");
  document.getElementById("cfgOSubjects").value = (CFG.oLevelSubjects || []).join("\n");
  document.getElementById("cfgASubjects").value = (CFG.aLevelSubjects || []).join("\n");
  document.getElementById("cfgTransport").value = (CFG.transport || []).map(t => `${t.area} | ${t.price || 0}`).join("\n");
  document.getElementById("cfgDates").value = (CFG.dates || []).map(d => `${d.title} | ${d.date}`).join("\n");
  document.getElementById("cfgFaqs").value = (CFG.faqs || []).map(f => `${f.q} | ${f.a}`).join("\n");
  setVal("cfgPrinName", CFG.principalName || "Office of the Director — Mabelreign Campus");
  setVal("cfgPrinTitle", CFG.principalTitle || "MABELREIGN CAMPUS DIRECTOR & ADMINISTRATION");
  setVal("cfgPrinMsg", CFG.principalMessage || "");
  renderDownloadsList();
  loadAdminCollections();
}

async function saveConfig() {
  const lines = id => document.getElementById(id).value.split("\n").map(s => s.trim()).filter(Boolean);
  CFG.announcement = document.getElementById("cfgTicker").value.trim();
  CFG.countdown = { title: document.getElementById("cfgCdTitle").value.trim(), targetDate: (document.getElementById("cfgCdDate").value || "2027-01-12") + "T07:30:00" };
  CFG.contact = { phoneDisplay: document.getElementById("cfgPhones").value.trim(), waNumber: document.getElementById("cfgWa").value.trim(), hours: document.getElementById("cfgHours").value.trim(), fbUrl: document.getElementById("cfgFb").value.trim(), igUrl: document.getElementById("cfgIg").value.trim() };
  CFG.fees = { oTerm: Number(document.getElementById("feeOTerm").value), aTerm: Number(document.getElementById("feeATerm").value), monthly: Number(document.getElementById("feeMonthly").value), nfO: Number(document.getElementById("feeNfO").value), nfA: Number(document.getElementById("feeNfA").value) };
  CFG.bursar = { name: document.getElementById("bursarName").value.trim(), phone: document.getElementById("bursarPhone").value.trim(), wa: document.getElementById("bursarWa").value.trim() };
  CFG.paymentMethods = document.getElementById("cfgPayMethods").value.trim();
  if (lines("cfgOSubjects").length) CFG.oLevelSubjects = lines("cfgOSubjects");
  if (lines("cfgASubjects").length) CFG.aLevelSubjects = lines("cfgASubjects");
  if (lines("cfgTransport").length) CFG.transport = lines("cfgTransport").map(l => { const [a, p] = l.split("|"); return { area: a.trim(), price: Number(p || 0) }; });
  if (lines("cfgDates").length) CFG.dates = lines("cfgDates").map(l => { const [t, d] = l.split("|"); return { title: t.trim(), date: (d || "").trim() }; });
  if (lines("cfgFaqs").length) CFG.faqs = lines("cfgFaqs").map(l => { const [q, a] = l.split("|"); return { q: q.trim(), a: (a || "").trim() }; });
  CFG.principalName = document.getElementById("cfgPrinName").value.trim();
  CFG.principalTitle = document.getElementById("cfgPrinTitle").value.trim();
  CFG.principalMessage = document.getElementById("cfgPrinMsg").value.trim();
  const prinFile = document.getElementById("cfgPrinPhoto").files[0];
  if (prinFile) CFG.principalPhoto = await uploadMedia(prinFile, "staff");
  const { error } = await SB.from("site_config").upsert({ id: 1, data: CFG });
  alert(error ? "Error saving: " + error.message : "✅ Saved & published to live website!");
}

function renderDownloadsList() {
  const list = CFG.downloads || [];
  document.getElementById("adminDownloadsList").innerHTML = list.map((d, i) => `
    <div class="admin-row"><div><strong>📄 ${d.title}</strong><br/><small><a href="${d.url}" target="_blank">Preview PDF ↗</a></small></div>
    <button type="button" class="btn-del" onclick="delPdf(${i})">Delete</button></div>`).join("");
}

window.delPdf = async (idx) => {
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
      <option ${a.status.startsWith("Received") ? "selected" : ""}>Received — Pending Review</option>
      <option ${a.status.startsWith("Under Review") ? "selected" : ""}>Under Review — Admissions Office</option>
      <option ${a.status.startsWith("Accepted") ? "selected" : ""}>Accepted — Ready for Orientation</option>
    </select><button type="button" class="btn-del" onclick="delItem('applications','${a.id}')">Delete</button></div></div>`).join("") : "<p class='muted-note'>No online applications submitted yet.</p>";

  document.getElementById("adminGalleryList").innerHTML = (gal.data || []).map(g => `
    <div class="admin-row"><img src="${g.image_url}" alt=""/><div><strong>${g.title}</strong> (${g.category || "Classrooms & Labs"})<br/><small>${g.caption || ""}</small></div>
    <button type="button" class="btn-del" onclick="delItem('gallery_items','${g.id}')">Delete</button></div>`).join("");

  document.getElementById("adminNewsList").innerHTML = (news.data || []).map(n => `
    <div class="admin-row"><div><strong>${n.title}</strong> (${n.event_date || ""})<br/><small>${n.body}</small></div>
    <button type="button" class="btn-del" onclick="delItem('news_items','${n.id}')">Delete</button></div>`).join("");

  document.getElementById("adminReviewsList").innerHTML = (rev.data || []).map(r => `
    <div class="admin-row"><div><strong>${r.name}</strong> (${r.role} • ${r.suburb}) — ${r.approved ? "✅ Live" : "⏳ Pending"}<br/><small>${r.message}</small></div>
    <div>${!r.approved ? `<button type="button" class="btn-ok" onclick="approveRev('${r.id}')">Approve</button>` : ""}
    <button type="button" class="btn-del" onclick="delItem('testimonials','${r.id}')">Delete</button></div></div>`).join("");
}

window.updateAppStatus = async (id, status) => {
  await SB.from("applications").update({ status }).eq("id", id);
  alert("✅ Application status updated to: " + status);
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
document.getElementById("adminSetupForm").onsubmit = async (e) => {
  e.preventDefault();
  const newUsername = document.getElementById("newAdmUser").value.trim();
  const newPassword = document.getElementById("newAdmPass").value;
  const { error: pwErr } = await SB.auth.updateUser({ password: newPassword });
  if (pwErr && !pwErr.message.toLowerCase().includes("different")) {
    return alert("Password update error: " + pwErr.message);
  }
  CFG.adminUsername = newUsername;
  CFG.adminConfigured = true;
  const { error: dbErr } = await SB.from("site_config").upsert({ id: 1, data: CFG });
  if (dbErr) return alert("Database save error: " + dbErr.message);
  alert("Security setup complete! Opening dashboard...");
  showGate("adminApp");
  populateAdmin();
};
