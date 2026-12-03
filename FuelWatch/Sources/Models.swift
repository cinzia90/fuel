import Foundation

// Un giorno di allenamento, cosi come viene letto dal file JSON generato dalla PWA:
// https://cinzia90.github.io/fuel/<base>siri/watchapp/<AAAA-MM-GG>.json
struct DayPlan: Codable {
    let data: String
    let giornoSett: String
    let tipoCarb: String
    let riposo: Bool
    let titolo: String
    let icona: String
    let esercizi: [Exercise]
}

struct Exercise: Codable, Identifiable, Hashable {
    let nome: String
    let serie: String
    let peso: String
    let note: String
    let recupero: Int
    let immagine: String
    let superset: Bool

    var id: String { nome }

    // Reps / dettaglio serie (es. "3x8/10"). Vuoto -> "-".
    var serieView: String { serie.isEmpty ? "-" : serie }
    var pesoView: String { peso.isEmpty ? "da impostare" : peso }
}
