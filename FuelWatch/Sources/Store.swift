import Foundation
import SwiftUI

// Scarica l'allenamento del giorno dalla PWA (GitHub Pages). Nessuna configurazione:
// l'app legge il codice cliente salvato (default "cinzia") e prende il file del giorno.
@MainActor
final class Store: ObservableObject {
    @Published var plan: DayPlan?
    @Published var loading = false
    @Published var error: String?

    static let site = "https://cinzia90.github.io/fuel/"

    // Codice cliente salvato sul dispositivo. "cinzia" = cartella data/, gli altri = clienti/<codice>/.
    var code: String {
        get { UserDefaults.standard.string(forKey: "fuel.code") ?? "cinzia" }
        set { UserDefaults.standard.set(newValue, forKey: "fuel.code") }
    }

    private func base() -> String {
        let c = code.trimmingCharacters(in: .whitespaces).lowercased()
        return (c == "cinzia" || c.isEmpty) ? "data/" : "clienti/\(c)/"
    }

    func todayString() -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }

    func load() async {
        loading = true
        error = nil
        let urlStr = Self.site + base() + "siri/watchapp/" + todayString() + ".json"
        guard let url = URL(string: urlStr) else {
            error = "URL non valido"
            loading = false
            return
        }
        do {
            var req = URLRequest(url: url)
            req.cachePolicy = .reloadIgnoringLocalCacheData
            req.timeoutInterval = 20
            let (data, resp) = try await URLSession.shared.data(for: req)
            if let http = resp as? HTTPURLResponse, http.statusCode == 404 {
                plan = DayPlan(data: todayString(), giornoSett: "", tipoCarb: "",
                               riposo: true, titolo: "Fuori programma",
                               icona: "\u{1F4C5}", esercizi: [])
            } else {
                plan = try JSONDecoder().decode(DayPlan.self, from: data)
            }
        } catch {
            self.error = "Nessuna connessione o allenamento non trovato.\nTocca per riprovare."
        }
        loading = false
    }
}
