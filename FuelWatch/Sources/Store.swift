import Foundation
import SwiftUI

// Scarica allenamento + alimentazione + ciclizzazione dalla PWA (GitHub Pages),
// le STESSE fonti dell'iPhone. Nessuna configurazione: usa il codice cliente salvato.
@MainActor
final class Store: ObservableObject {
    @Published var allenamento: Allenamento?
    @Published var alimentazione: Alimentazione?
    @Published var ciclizzazione: Ciclizzazione?
    @Published var loading = false
    @Published var error: String?

    static let site = "https://cinzia90.github.io/fuel/"

    // Codice cliente salvato sul dispositivo ("cinzia" = cartella data/, altri = clienti/<codice>/).
    var code: String {
        get { UserDefaults.standard.string(forKey: "fuel.code") ?? "cinzia" }
        set { UserDefaults.standard.set(newValue, forKey: "fuel.code") }
    }

    private func base() -> String {
        let c = code.trimmingCharacters(in: .whitespaces).lowercased()
        return (c == "cinzia" || c.isEmpty) ? "data/" : "clienti/\(c)/"
    }

    // Giorno della settimana JS-style: 0 = domenica ... 6 = sabato.
    private func jsWeekday(_ date: Date = Date()) -> Int {
        let wd = Calendar(identifier: .gregorian).component(.weekday, from: date) // 1=dom..7=sab
        return wd - 1
    }

    // Tipo carboidrati di oggi: "A" (alto) o "B" (basso), stessa regola dell'iPhone.
    func dayType(_ date: Date = Date()) -> String {
        guard let r = ciclizzazione?.regola else { return "B" }
        if let alti = r.giorniAlti {
            return alti.contains(jsWeekday(date)) ? "A" : "B"
        }
        if let anc = r.dataAncora, let pat = r.pattern, !pat.isEmpty {
            let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian)
            f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
            if let a = f.date(from: anc) {
                let cal = Calendar(identifier: .gregorian)
                let g = cal.dateComponents([.day], from: cal.startOfDay(for: a), to: cal.startOfDay(for: date)).day ?? 0
                let i = ((g % pat.count) + pat.count) % pat.count
                return pat[i]
            }
        }
        return "B"
    }

    // Mappa giorno della settimana -> allenamento (come la PWA): lun=g1, mar=g2, gio=g3, ven=g4.
    private static let wmap: [Int: String] = [1: "g1", 2: "g2", 4: "g3", 5: "g4"]

    func todayGiorno() -> Giorno? {
        guard let gid = Self.wmap[jsWeekday()], let a = allenamento else { return nil }
        return a.giorni.first { $0.id == gid }
    }

    var settimaneCount: Int { max(allenamento?.settimaneCount ?? 4, 1) }

    func dietaOggi() -> (tipo: String, giorno: GiornoDieta)? {
        let t = dayType()
        guard let g = alimentazione?.giorni[t] else { return nil }
        return (t, g)
    }

    func load() async {
        loading = true
        error = nil
        async let a: Allenamento? = fetch("allenamento")
        async let al: Alimentazione? = fetch("alimentazione")
        async let c: Ciclizzazione? = fetch("ciclizzazione")
        let (ra, ral, rc) = await (a, al, c)
        if ra != nil { allenamento = ra }
        if ral != nil { alimentazione = ral }
        if rc != nil { ciclizzazione = rc }
        if allenamento == nil && alimentazione == nil {
            error = "Nessuna connessione o dati non trovati.\nTocca per riprovare."
        }
        loading = false
    }

    private func fetch<T: Decodable>(_ name: String) async -> T? {
        let v = Int(Date().timeIntervalSince1970)
        let s = Self.site + base() + name + ".json?v=\(v)"
        guard let url = URL(string: s) else { return nil }
        var req = URLRequest(url: url)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 20
        do {
            let (data, _) = try await URLSession.shared.data(for: req)
            return try JSONDecoder().decode(T.self, from: data)
        } catch {
            return nil
        }
    }
}
