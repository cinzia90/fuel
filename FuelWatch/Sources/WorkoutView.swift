import SwiftUI
import HealthKit

// Allenamento reale dal polso. Design semplice:
//  - non in corso: scegli il tipo con UN tocco (pulsanti grandi)
//  - in corso: battito/calorie/tempo GRANDI + un solo tasto rosso "Termina".
struct WorkoutView: View {
    @ObservedObject private var health = HealthManager.shared

    private let tipi: [(nome: String, icona: String, tipo: HKWorkoutActivityType)] = [
        ("Pesi",      "dumbbell.fill",        .traditionalStrengthTraining),
        ("Camminata", "figure.walk",          .walking),
        ("Corsa",     "figure.run",           .running),
        ("Cyclette",  "figure.indoor.cycle",  .cycling)
    ]

    var body: some View {
        Group {
            if health.running {
                live
            } else {
                picker
            }
        }
        .navigationTitle("Allenamento")
    }

    // --- Scelta allenamento ---
    private var picker: some View {
        List {
            Section {
                ForEach(tipi, id: \.nome) { t in
                    Button {
                        Fuel.tap(.start)
                        health.requestAuth { _ in health.start(t.tipo) }
                    } label: {
                        Label {
                            Text(t.nome).font(.body).foregroundStyle(.white)
                        } icon: {
                            Image(systemName: t.icona).foregroundStyle(Fuel.red)
                        }
                    }
                    .listRowBackground(Fuel.card)
                }
            } header: {
                Text("Cosa alleni?")
            } footer: {
                Text("Registra battito, calorie e chiude gli anelli Attività.")
                    .font(.caption2).foregroundStyle(Fuel.mute)
            }
        }
        .listStyle(.carousel)
    }

    // --- Allenamento in corso ---
    private var live: some View {
        ScrollView {
            VStack(spacing: 12) {
                // Tempo
                if let start = health.workoutStart {
                    TimelineView(.periodic(from: start, by: 1)) { ctx in
                        Text(elapsed(start, ctx.date))
                            .font(.system(size: 34, weight: .bold, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(.white)
                    }
                }

                // Battito + calorie
                HStack(spacing: 10) {
                    metric(icon: "heart.fill",
                           value: health.heartRate > 0 ? "\(Int(health.heartRate))" : "\u{2013}",
                           unit: "bpm", pulse: health.heartRate > 0)
                    metric(icon: "flame.fill",
                           value: "\(Int(health.activeEnergy))",
                           unit: "kcal", pulse: false)
                }

                Button {
                    Fuel.tap(.stop)
                    health.end()
                } label: {
                    Label("Termina", systemImage: "stop.fill")
                        .frame(maxWidth: .infinity)
                }
                .tint(Fuel.red)
                .padding(.top, 2)
            }
            .padding(.horizontal, 4)
        }
    }

    private func metric(icon: String, value: String, unit: String, pulse: Bool) -> some View {
        VStack(spacing: 2) {
            Image(systemName: icon)
                .font(.footnote)
                .foregroundStyle(Fuel.red)
                .pulse(active: pulse)
            Text(value)
                .font(.system(size: 22, weight: .bold, design: .rounded))
                .foregroundStyle(.white).monospacedDigit().minimumScaleFactor(0.6).lineLimit(1)
            Text(unit).font(.system(size: 9)).foregroundStyle(Fuel.mute)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 8)
        .background(RoundedRectangle(cornerRadius: 12).fill(Fuel.card))
    }

    private func elapsed(_ start: Date, _ now: Date) -> String {
        let s = max(0, Int(now.timeIntervalSince(start)))
        return String(format: "%d:%02d", s / 60, s % 60)
    }
}
