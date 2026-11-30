// Configurazione Fuel.
// I pesi vengono salvati in cloud (Supabase) cosi iPhone e Apple Watch
// vedono gli stessi valori. Finche questi campi sono vuoti, l'app funziona
// comunque salvando i pesi solo su questo dispositivo (localStorage).
window.FUEL_CONFIG = {
  // Progetto Supabase "fuel". Chiave PUBBLICA (publishable) - puo stare qui.
  // NON mettere mai la chiave "secret" (sb_secret_...): e privata/admin.
  supabaseUrl: "https://gcpjlvdminiexzemqary.supabase.co",
  supabaseAnonKey: "sb_publishable_sYMO7XU6CAb6nBKLUWxUPw_GTXdjMnU",
  // Identificativo del proprietario dei pesi (personale). Lascialo cosi.
  owner: "cinzia"
};
