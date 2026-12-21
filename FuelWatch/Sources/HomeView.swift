import SwiftUI

// Schermata principale: in cima l'allenamento + la dieta PREVISTI per oggi,
// ma da qui si puo navigare in TUTTO (ogni allenamento, Giorno A e Giorno B).
struct HomeView: View {
    @ObservedObject var store: Store
    @ObservedObject var weights: WeightStore

    private var tipoOggi: String { store.dayType() }

    var body: some View {
        List {
            // ---- OGGI ----
            Section("Oggi") {
                // Badge giorno A/B
                HStack {
                    Text(tipoOggi == "A" ? "Giorno A \u{00B7} carbo ALTI" : "Giorno B \u{00B7} carbo bassi")
                        .font(.caption).bold()
                        .foregroundStyle(Fuel.text)
                    Spacer()
                }
                .listRowBackground(Fuel.redGrad)   // etichetta (non cliccabile): rosso sfumato, distinta dalle righe grigie

                // Allenamento di oggi (o riposo)
                if let g = store.todayGiorno() {
                    NavigationLink {
                        DayWorkoutView(giorno: g, store: store, weights: weights)
                    } label: {
                        Label {
                            VStack(alignment: .leading, spacing: 1) {
                                Text("Allenamento di oggi").font(.caption2).foregroundStyle(Fuel.mute)
                                Text(g.nome).font(.footnote).foregroundStyle(Fuel.text).lineLimit(2)
                            }
                        } icon: {
                            Image(systemName: g.muscleSymbol).foregroundStyle(Fuel.red)
                        }
                    }
                    .listRowBackground(Fuel.card)
                } else {
                    HStack(spacing: 8) {
                        Text("\u{1F634}").font(.title3)
                        VStack(alignment: .leading, spacing: 1) {
                            Text("Oggi riposo").font(.footnote).foregroundStyle(Fuel.text)
                            Text("Goditi il recupero \u{1F4AA}").font(.caption2).foregroundStyle(Fuel.mute)
                        }
                    }
                    .listRowBackground(Fuel.card)
                }

                // Dieta di oggi
                if let d = store.dietaOggi() {
                    NavigationLink {
                        DietView(tipo: d.tipo, giorno: d.giorno, eaa: store.alimentazione?.eaa)
                    } label: {
                        Label {
                            VStack(alignment: .leading, spacing: 1) {
                                Text("Dieta di oggi").font(.caption2).foregroundStyle(Fuel.mute)
                                Text(d.giorno.nome).font(.footnote).foregroundStyle(Fuel.text).lineLimit(1)
                            }
                        } icon: {
                            Image(systemName: "fork.knife").foregroundStyle(Fuel.red)
                        }
                    }
                    .listRowBackground(Fuel.card)
                }

                // Allenamento reale (battito + calorie + anelli)
                NavigationLink {
                    WorkoutView()
                } label: {
                    Label {
                        Text("Allenati ora").font(.footnote).foregroundStyle(.white)
                    } icon: {
                        Image(systemName: "heart.fill").foregroundStyle(Fuel.red)
                    }
                }
                .listRowBackground(Fuel.card)

                // Controllo di oggi (acqua, cardio, passi)
                NavigationLink {
                    ControlView(weights: weights)
                } label: {
                    Label {
                        Text("Controllo di oggi").font(.footnote).foregroundStyle(Fuel.text)
                    } icon: {
                        Image(systemName: "checkmark.seal.fill").foregroundStyle(Fuel.red)
                    }
                }
                .listRowBackground(Fuel.card)
            }

            // ---- TUTTI GLI ALLENAMENTI ----
            if let giorni = store.allenamento?.giorni, !giorni.isEmpty {
                Section("Allenamenti") {
                    ForEach(giorni) { g in
                        NavigationLink {
                            DayWorkoutView(giorno: g, store: store, weights: weights)
                        } label: {
                            Label {
                                Text(g.nome).font(.footnote).foregroundStyle(Fuel.text).lineLimit(2)
                            } icon: {
                                Image(systemName: g.muscleSymbol).foregroundStyle(Fuel.red)
                            }
                        }
                        .listRowBackground(Fuel.card)
                    }
                }
            }

            // ---- ALIMENTAZIONE (entrambi i giorni) ----
            if let al = store.alimentazione {
                Section("Alimentazione") {
                    ForEach(["A", "B"], id: \.self) { t in
                        if let gd = al.giorni[t] {
                            NavigationLink {
                                DietView(tipo: t, giorno: gd, eaa: al.eaa)
                            } label: {
                                Text(gd.nome).font(.footnote).foregroundStyle(Fuel.text).lineLimit(1)
                            }
                            .listRowBackground(Fuel.card)
                        }
                    }
                }
            }

            // ---- IMPOSTAZIONI ----
            Section {
                NavigationLink {
                    SettingsView(store: store)
                } label: {
                    Label("Codice: \(store.code)", systemImage: "person.crop.circle").font(.caption)
                }
                .listRowBackground(Color.clear)
            }
        }
        .listStyle(.carousel)
    }
}
