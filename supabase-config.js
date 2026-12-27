window.SUPABASE_URL = "https://" + ["svazownqcnvvgrjcivhu", "supabase", "co"].join(".");
window.SUPABASE_ANON_KEY = "sb_publishable_B5TCZBLpTC-aMu5oYXgbQg_lw_YwHck";
window.ADMIN_EMAIL = ["auxiliaryacademymabel", "gmail.com"].join("@");

window.initSupabase = function () {
  return new Promise((resolve) => {
    if (window.sbClient) return resolve(window.sbClient);
    if (window.supabase && window.supabase.createClient) {
      window.sbClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      return resolve(window.sbClient);
    }
    const s = document.createElement("script");
    s.src = "https://" + ["cdn", "jsdelivr", "net"].join(".") + "/npm/@supabase/supabase-js@2";
    s.onload = () => {
      window.sbClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      resolve(window.sbClient);
    };
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
};
