import SwiftUI

// Alimentazione di un giorno (A o B), con i pasti e le alternative.
struct DietView: View {
    let tipo: String
    let giorno: GiornoDieta
    let eaa: String?

    var body: some View {
        List {
            Section {
                VStack(alignment: .leading, spacing: 2) {
                    Text(giorno.nome).font(.headline).foregroundStyle(.white)
                    if let s = giorno.sottotitolo, !s.isEmpty {
                        Text(s).font(.caption2).foregroundStyle(tipo == "A" ? Fuel.red : Fuel.mute)
                    }
                }
                .listRowBackground(Color.clear)
            }

            ForEach(giorno.pasti) { pasto in
                Section(pasto.nome) {
                    macro("Proteine", pasto.proteine)
                    macro("Carboidrati", pasto.carboidrati)
                    macro("Grassi", pasto.grassi)
                }
            }

            if let e = eaa, !e.isEmpty {
                Section("EAA") {
                    Text(e).font(.caption2).foregroundStyle(Fuel.mute)
                        .listRowBackground(Fuel.cardGrad)
                }
            }
        }
        .listStyle(.carousel)
        .navigationTitle("Giorno \(tipo)")
    }

    @ViewBuilder
    private func macro(_ titolo: String, _ voci: [String]) -> some View {
        if !voci.isEmpty {
            VStack(alignment: .leading, spacing: 3) {
                Text(titolo.uppercased()).font(.system(size: 9)).bold().foregroundStyle(Fuel.red)
                ForEach(Array(voci.enumerated()), id: \.offset) { _, v in
                    if v.hasPrefix("\u{2139}\u{FE0F}") || v.hasPrefix("\u{2139}") {
                        // nota (opzione avena): in corsivo tenue
                        Text(v).font(.system(size: 11)).italic().foregroundStyle(Fuel.mute)
                    } else {
                        HStack(alignment: .top, spacing: 4) {
                            Text("\u{2022}").font(.caption2).foregroundStyle(Fuel.mute)
                            Text(v).font(.caption).foregroundStyle(.white)
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .listRowBackground(Fuel.cardGrad)
        }
    }
}
