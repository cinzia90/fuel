import SwiftUI

// "Controllo di oggi" sul Watch: acqua, cardio, passi.
// Usa le STESSE chiavi cloud dell'iPhone (owner=cinzia):
//   ctrl|acqua|<data>   (ml)   ctrl|cardioAM|<data> / ctrl|cardioPost|<data> ("1"/"")   ctrl|passi|<data>
// Cosi iPhone e Watch mostrano gli stessi numeri.
struct ControlView: View {
    @ObservedObject var weights: WeightStore
    @ObservedObject private var health = HealthManager.shared

    private let acquaGoal = 4000.0
    private let passiGoal = 10000.0

    private var iso: String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: Date())
        return String(format: "%04d-%02d-%02d", c.year ?? 2000, c.month ?? 1, c.day ?? 1)
    }

    private func num(_ field: String) -> Double {
        Double(weights.value(exId: "ctrl", field: field, base: "").replacingOccurrences(of: ",", with: ".")) ?? 0
    }
    private func flag(_ field: String) -> Bool {
        weights.value(exId: "ctrl", field: field, base: "") == "1"
    }

    private var acqua: Double { num("acqua|\(iso)") }
    // Passi: il piu alto tra quelli letti da Salute sull'orologio e quelli nel cloud.
    private var passi: Double { max(num("passi|\(iso)"), Double(health.steps)) }

    var body: some View {
        List {
            // ---- ACQUA ----
            Section("\u{1F4A7} Acqua") {
                let litri = acqua / 1000.0
                let ok = acqua >= acquaGoal
                HStack {
                    Text(String(format: "%.1f / 4 L", litri))
                        .font(.headline).foregroundStyle(ok ? Fuel.red : Fuel.text)
                    if ok { Text("\u{2713}").foregroundStyle(Fuel.red) }
                    Spacer()
                }
                .listRowBackground(Fuel.card)

                ProgressView(value: min(acqua, acquaGoal), total: acquaGoal)
                    .tint(Fuel.red)
                    .animation(.easeOut(duration: 0.35), value: acqua)
                    .listRowBackground(Fuel.card)

                HStack(spacing: 6) {
                    acquaButton("+250", 250)
                    acquaButton("+500", 500)
                    acquaButton("\u{2212}250", -250)
                }
                .listRowBackground(Color.clear)
            }

            // ---- CARDIO ----
            Section("\u{1F3C3} Cardio") {
                cardioToggle("Mattutino 30'", "cardioAM|\(iso)")
                cardioToggle("Post 20'", "cardioPost|\(iso)")
            }

            // ---- PASSI ----
            Section("\u{1F45F} Passi") {
                let ok = passi >= passiGoal
                HStack {
                    Text("\(Int(passi)) / 10.000")
                        .font(.headline).foregroundStyle(ok ? Fuel.red : Fuel.text)
                    if ok { Text("\u{2713}").foregroundStyle(Fuel.red) }
                    Spacer()
                }
                .listRowBackground(Fuel.card)
                Text("Letti in automatico dall'orologio (Salute).")
                    .font(.caption2).foregroundStyle(Fuel.mute)
                    .listRowBackground(Color.clear)
            }
        }
        .listStyle(.carousel)
        .navigationTitle("Controllo")
        .onAppear { health.readTodaySteps() }
        .onChange(of: health.steps) { v in
            // Salva i passi dell'orologio nel cloud, cosi anche l'iPhone li vede.
            if v > 0 && Double(v) > num("passi|\(iso)") {
                Task { await weights.set(exId: "ctrl", field: "passi|\(iso)", value: String(v)) }
            }
        }
    }

    private func acquaButton(_ label: String, _ delta: Double) -> some View {
        Button(label) {
            Fuel.tap(delta > 0 ? .click : .directionDown)
            let nv = max(0, acqua + delta)
            Task { await weights.set(exId: "ctrl", field: "acqua|\(iso)", value: String(Int(nv))) }
            if delta > 0 { health.saveWater(ml: delta) }   // anche in app Salute
        }
        .font(.footnote).buttonStyle(.bordered).tint(Fuel.red)
    }

    private func cardioToggle(_ label: String, _ field: String) -> some View {
        let on = flag(field)
        return Button {
            Fuel.tap(on ? .click : .success)
            Task { await weights.set(exId: "ctrl", field: field, value: on ? "" : "1") }
        } label: {
            HStack {
                Image(systemName: on ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(on ? Fuel.red : Fuel.mute)
                    .bounce(on: on)
                Text(label).foregroundStyle(Fuel.text)
                Spacer()
            }
        }
        .listRowBackground(Fuel.card)
    }
}
