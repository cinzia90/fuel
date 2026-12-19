import Foundation
import SwiftUI

// Pesi condivisi col cloud Supabase (la STESSA tabella dell'iPhone: fuel_dati).
// Chiave identica alla PWA: k = "<idEsercizio>|<campo>"  (campo = "ultimo" | "w1".."wN").
// Un peso cambiato qui compare su iPhone appena riapre/sincronizza l'app.
@MainActor
final class WeightStore: ObservableObject {
    @Published var overrides: [String: String] = [:]   // k -> valore

    // URL + chiave PUBBLICA (publishable) = identici a config.js della PWA. Pubblici per natura.
    static let url = "https://gcpjlvdminiexzemqary.supabase.co/rest/v1/fuel_dati"
    static let apiKey = "sb_publishable_sYMO7XU6CAb6nBKLUWxUPw_GTXdjMnU"

    var owner = "cinzia"

    private struct Row: Codable { let k: String; let v: String? }

    private func authHeaders(_ req: inout URLRequest) {
        req.setValue(Self.apiKey, forHTTPHeaderField: "apikey")
        req.setValue("Bearer " + Self.apiKey, forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
    }

    // Scarica tutti gli override dell'utente.
    func fetch() async {
        guard var comps = URLComponents(string: Self.url) else { return }
        comps.queryItems = [
            URLQueryItem(name: "owner", value: "eq." + owner),
            URLQueryItem(name: "select", value: "k,v")
        ]
        guard let u = comps.url else { return }
        var req = URLRequest(url: u)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 15
        authHeaders(&req)
        do {
            let (data, _) = try await URLSession.shared.data(for: req)
            if let rows = try? JSONDecoder().decode([Row].self, from: data) {
                var m: [String: String] = [:]
                for r in rows { m[r.k] = r.v ?? "" }
                overrides = m
            }
        } catch { /* offline: tiene gli ultimi valori */ }
    }

    func key(_ exId: String, _ field: String) -> String { exId + "|" + field }

    // Valore da mostrare: override utente se presente, altrimenti il valore iniziale dei dati.
    func value(exId: String, field: String, base: String) -> String {
        if let o = overrides[key(exId, field)] { return o }
        return base
    }

    func has(exId: String, field: String) -> Bool {
        overrides[key(exId, field)] != nil
    }

    // Salva (upsert) su Supabase + aggiorna localmente (UI immediata).
    func set(exId: String, field: String, value: String) async {
        let k = key(exId, field)
        overrides[k] = value
        guard var comps = URLComponents(string: Self.url) else { return }
        comps.queryItems = [URLQueryItem(name: "on_conflict", value: "owner,k")]
        guard let u = comps.url else { return }
        var req = URLRequest(url: u)
        req.httpMethod = "POST"
        authHeaders(&req)
        req.setValue("resolution=merge-duplicates", forHTTPHeaderField: "Prefer")
        let vAny: Any = value.isEmpty ? NSNull() : value
        let body: [[String: Any]] = [["owner": owner, "k": k, "v": vAny]]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        _ = try? await URLSession.shared.data(for: req)
    }
}
