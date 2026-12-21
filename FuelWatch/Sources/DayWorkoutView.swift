import SwiftUI

// Elenco esercizi di un giorno di allenamento (qualunque, non solo oggi).
struct DayWorkoutView: View {
    let giorno: Giorno
    @ObservedObject var store: Store
    @ObservedObject var weights: WeightStore

    var body: some View {
        List {
            Section {
                HStack(spacing: 10) {
                    Image(systemName: giorno.muscleSymbol)
                        .font(.title3).foregroundStyle(Fuel.red)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(giorno.nome).font(.headline).foregroundStyle(Fuel.text)
                        if let f = giorno.focus, !f.isEmpty {
                            Text(f).font(.caption2).foregroundStyle(Fuel.red)
                        }
                    }
                }
                .listRowBackground(Color.clear)
            }

            Section {
                ForEach(Array(giorno.esercizi.enumerated()), id: \.element.id) { i, ex in
                    NavigationLink {
                        ExerciseDetailView(index: i + 1, total: giorno.esercizi.count,
                                           ex: ex, store: store, weights: weights)
                    } label: {
                        HStack(spacing: 10) {
                            Text("\(i + 1)")
                                .font(.system(.footnote, design: .rounded)).bold()
                                .foregroundStyle(Fuel.text)
                                .frame(width: 24, height: 24)
                                .background(Circle().fill(ex.isSuperset ? AnyShapeStyle(Fuel.redDark) : AnyShapeStyle(Fuel.redGrad)))
                            VStack(alignment: .leading, spacing: 2) {
                                Text(ex.nome).font(.footnote).foregroundStyle(Fuel.text).lineLimit(2)
                                Text("\(ex.serieView)  \u{00B7}  \(pesoCorrente(ex))")
                                    .font(.caption2).foregroundStyle(Fuel.mute).lineLimit(1)
                            }
                        }
                    }
                    .listRowBackground(Fuel.card)
                }
            }
        }
        .listStyle(.carousel)
        .navigationTitle(giorno.id.uppercased())
    }

    // Mostra l'ultimo peso valorizzato (override o dato iniziale) per anteprima nella lista.
    private func pesoCorrente(_ ex: Exercise) -> String {
        var fields = ["ultimo"]
        for w in 1...max(store.settimaneCount, 30) { fields.append("w\(w)") }
        var last = ""
        for f in fields {
            let base = baseValue(ex, f)
            let v = weights.value(exId: ex.id, field: f, base: base)
            if !v.isEmpty { last = v }
        }
        return last.isEmpty ? "da impostare" : last
    }

    private func baseValue(_ ex: Exercise, _ field: String) -> String {
        if field == "ultimo" { return ex.ultimo ?? "" }
        if field.hasPrefix("w") {
            let n = String(field.dropFirst())
            return ex.settimane?[n] ?? ""
        }
        return ""
    }
}
