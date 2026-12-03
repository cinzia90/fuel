import SwiftUI

struct ExerciseDetailView: View {
    let index: Int
    let total: Int
    let ex: Exercise

    @State private var showTimer = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {

                // Foto esercizio (caricata dal sito). Placeholder se assente.
                if let url = URL(string: ex.immagine), !ex.immagine.isEmpty {
                    AsyncImage(url: url) { phase in
                        switch phase {
                        case .success(let img):
                            img.resizable().scaledToFill()
                        case .failure:
                            placeholder
                        default:
                            ProgressView().tint(Fuel.red)
                                .frame(maxWidth: .infinity, minHeight: 90)
                        }
                    }
                    .frame(height: 110)
                    .frame(maxWidth: .infinity)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                Text(ex.nome).font(.headline).foregroundStyle(.white)

                HStack(spacing: 8) {
                    chip(title: "Serie", value: ex.serieView)
                    chip(title: "Peso", value: ex.pesoView, accent: true)
                }

                if ex.superset {
                    Text("\u{1F501} SUPERSET").font(.caption2).bold().foregroundStyle(Fuel.red)
                }

                if !ex.note.isEmpty {
                    Text(ex.note).font(.caption2).foregroundStyle(Fuel.mute)
                }

                Button {
                    showTimer = true
                } label: {
                    Label("Avvia recupero \(fmt(ex.recupero))", systemImage: "timer")
                        .frame(maxWidth: .infinity)
                }
                .tint(Fuel.red)
                .padding(.top, 2)
            }
            .padding(.horizontal, 2)
        }
        .navigationTitle("\(index)/\(total)")
        .sheet(isPresented: $showTimer) {
            RestTimerView(total: max(ex.recupero, 5))
        }
    }

    private var placeholder: some View {
        ZStack {
            Fuel.card
            Image(systemName: "dumbbell.fill").font(.title).foregroundStyle(Fuel.mute)
        }
        .frame(maxWidth: .infinity, minHeight: 90)
    }

    private func chip(title: String, value: String, accent: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(title.uppercased()).font(.system(size: 9)).foregroundStyle(Fuel.mute)
            Text(value).font(.footnote).bold()
                .foregroundStyle(accent ? Fuel.red : .white)
                .lineLimit(3).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(6)
        .background(RoundedRectangle(cornerRadius: 8).fill(Fuel.card))
    }

    private func fmt(_ s: Int) -> String {
        s >= 60 ? "\(s / 60):\(String(format: "%02d", s % 60))" : "\(s)s"
    }
}
