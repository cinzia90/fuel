import Foundation

// =====================================================================
// I dati vengono letti DIRETTAMENTE dalle stesse fonti della PWA iPhone
// (https://cinzia90.github.io/fuel/<base>allenamento.json , alimentazione.json ,
// ciclizzazione.json) cosi iPhone e Apple Watch sono SEMPRE allineati.
// =====================================================================

// ---- ALLENAMENTO ----
struct Allenamento: Codable {
    let settimaneCount: Int?
    let giorni: [Giorno]
}

struct Giorno: Codable, Identifiable {
    let id: String
    let nome: String
    let focus: String?
    let esercizi: [Exercise]

    // Icona SF Symbol che illustra il gruppo muscolare del giorno (dal nome/focus).
    var muscleSymbol: String {
        let s = (nome + " " + (focus ?? "")).lowercased()
        if s.contains("glute") { return "figure.cross.training" }
        if s.contains("femor") || s.contains("quadr") || s.contains("gamb") || s.contains("lower") { return "figure.strengthtraining.functional" }
        if s.contains("dorso") || s.contains("schien") || s.contains("spall") || s.contains("bracc") || s.contains("petto") || s.contains("upper") { return "figure.strengthtraining.traditional" }
        return "dumbbell.fill"
    }
}

// Bool tollerante: accetta true/false, oppure stringhe ("true", "g2-e8", "" = false),
// oppure numeri (0 = false). Evita che un tipo inatteso nel JSON blocchi tutta la decodifica.
struct FlexBool: Codable, Hashable {
    let value: Bool
    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if let b = try? c.decode(Bool.self) { value = b }
        else if let s = try? c.decode(String.self) {
            let t = s.lowercased()
            value = !(s.isEmpty || t == "false" || t == "0" || t == "no")
        } else if let i = try? c.decode(Int.self) { value = i != 0 }
        else if let d = try? c.decode(Double.self) { value = d != 0 }
        else { value = false }
    }
    func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer(); try c.encode(value)
    }
}

struct Exercise: Codable, Identifiable, Hashable {
    let eid: String?          // "id" nel JSON (chiave stabile, es. "g1-e1")
    let nome: String
    let serie: String?
    let note: String?
    let recupero: String?
    let immagine: String?
    let superset: FlexBool?
    let ultimo: String?
    let settimane: [String: String]?

    enum CodingKeys: String, CodingKey {
        case eid = "id", nome, serie, note, recupero, immagine, superset, ultimo, settimane
    }

    // Chiave stabile per salvare i pesi (identica a quella dell'iPhone).
    var id: String { eid ?? nome }

    var serieView: String { (serie?.isEmpty == false) ? serie! : "-" }
    var noteText: String { note ?? "" }
    var isSuperset: Bool { superset?.value ?? false }

    // URL foto assoluto (il JSON ha un percorso relativo tipo "img/exercises/...").
    var immagineURL: String {
        guard let im = immagine, !im.isEmpty else { return "" }
        if im.hasPrefix("http") { return im }
        return "https://cinzia90.github.io/fuel/" + im
    }

    // Recupero in secondi, interpretando il testo (es. "90 sec", "1 min").
    var recuperoSec: Int {
        let s = (recupero ?? "").lowercased()
        if let r = s.range(of: #"(\d+(?:[.,]\d+)?)\s*min"#, options: .regularExpression) {
            let num = s[r].replacingOccurrences(of: ",", with: ".")
                .components(separatedBy: CharacterSet(charactersIn: "0123456789.").inverted).joined()
            return Int((Double(num) ?? 0) * 60)
        }
        if let r = s.range(of: #"(\d+)\s*sec"#, options: .regularExpression) {
            let num = s[r].components(separatedBy: CharacterSet.decimalDigits.inverted).joined()
            return Int(num) ?? 90
        }
        return 90 // default consigliato quando non indicato
    }
}

// ---- ALIMENTAZIONE ----
struct Alimentazione: Codable {
    let eaa: String?
    let giorni: [String: GiornoDieta]   // chiavi "A" e "B"
}

struct GiornoDieta: Codable {
    let nome: String
    let sottotitolo: String?
    let pasti: [Pasto]
}

struct Pasto: Codable, Identifiable {
    let id: String
    let nome: String
    let proteine: [String]
    let carboidrati: [String]
    let grassi: [String]
}

// ---- CICLIZZAZIONE (regola A/B) ----
struct Ciclizzazione: Codable {
    let regola: Regola
}

struct Regola: Codable {
    let giorniAlti: [Int]?
    let dataAncora: String?
    let pattern: [String]?
}
