import SwiftUI

struct WorkoutView: View {
    let plan: DayPlan
    @ObservedObject var store: Store

    private var sottotitolo: String {
        let g = plan.giornoSett.isEmpty ? "" : plan.giornoSett.prefix(1).uppercased() + plan.giornoSett.dropFirst()
        let t = plan.tipoCarb.isEmpty ? "" : "Giorno \(plan.tipoCarb)"
        return [g, t].filter { !$0.isEmpty }.joined(separator: " \u{00B7} ")
    }

    var body: some View {
        List {
            // Intestazione del giorno
            Section {
                VStack(alignment: .leading, spacing: 2) {
                    Text(plan.icona).font(.system(size: 34))
                    Text(plan.titolo).font(.headline).foregroundStyle(.white)
                    if !sottotitolo.isEmpty {
                        Text(sottotitolo).font(.caption2).foregroundStyle(Fuel.red)
                    }
                }
                .listRowBackground(Color.clear)
            }

            // Un esercizio per riga -> tocca per aprire la scheda
            Section {
                ForEach(Array(plan.esercizi.enumerated()), id: \.element.id) { i, ex in
                    NavigationLink {
                        ExerciseDetailView(index: i + 1, total: plan.esercizi.count, ex: ex)
                    } label: {
                        HStack(spacing: 10) {
                            Text("\(i + 1)")
                                .font(.system(.footnote, design: .rounded)).bold()
                                .foregroundStyle(.white)
                                .frame(width: 24, height: 24)
                                .background(Circle().fill(ex.superset ? Fuel.redDark : Fuel.red))
                            VStack(alignment: .leading, spacing: 2) {
                                Text(ex.nome).font(.footnote).foregroundStyle(.white)
                                    .lineLimit(2)
                                Text("\(ex.serieView)  \u{00B7}  \(ex.pesoView)")
                                    .font(.caption2).foregroundStyle(Fuel.mute).lineLimit(1)
                            }
                        }
                    }
                    .listRowBackground(Fuel.card)
                }
            }

            // Impostazioni / codice cliente
            Section {
                NavigationLink {
                    SettingsView(store: store)
                } label: {
                    Label("Codice: \(store.code)", systemImage: "person.crop.circle")
                        .font(.caption)
                }
                .listRowBackground(Color.clear)
            }
        }
        .listStyle(.carousel)
    }
}
