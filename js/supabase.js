
const SUPABASE_URL = "https://uyjwkgrggmitcwsmqrsb.supabase.co";
const SUPABASE_KEY = "sb_publishable_gsb6gG8G_QZCFDixG1W-yg_tpxOTkbQ";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase connected!");

