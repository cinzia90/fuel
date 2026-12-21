import SwiftUI

struct ExerciseDetailView: View {
    let index: Int
    let total: Int
    let ex: Exercise
    @ObservedObject var store: Store
    @ObservedObject var weights: WeightStore

    @State private var showTimer = false
    @State private var editingField: String? = nil   // "ultimo" | "w1"...

    // Ultima settimana con un valore (override o dato iniziale); controlla anche oltre S5.
    private var lastPopulatedWeek: Int {
        var last = 0
        let maxCheck = max(store.settimaneCount, 30)
        for i in 1...maxCheck {
            let base = ex.settimane?[String(i)] ?? ""
            if !weights.value(exId: ex.id, field: "w\(i)", base: base).isEmpty { last = i }
        }
        return last
    }

    // Mostra fino all'ultima popolata + 1 vuota (così aggiungi settimane riempiendole, anche oltre S5).
    private var weekFields: [String] {
        let n = max(lastPopulatedWeek + 1, 1)
        return (1...n).map { "w\($0)" }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {

                // Foto esercizio (dal sito)
                if let url = URL(string: ex.immagineURL), !ex.immagineURL.isEmpty {
                    AsyncImage(url: url) { phase in
                        switch phase {
                        case .success(let img): img.resizable().scaledToFill()
                        case .failure: placeholder
                        default: ProgressView().tint(Fuel.red).frame(maxWidth: .infinity, minHeight: 90)
                        }
                    }
                    .frame(height: 110)
                    .frame(maxWidth: .infinity)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }

                Text(ex.nome).font(.headline).foregroundStyle(Fuel.text)

                HStack(spacing: 8) {
                    chip(title: "Serie", value: ex.serieView)
                    chip(title: "Recupero", value: fmt(ex.recuperoSec), accent: true)
                }

                if ex.isSuperset {
                    Text("\u{1F501} SUPERSET").font(.caption2).bold().foregroundStyle(Fuel.text)
                        .padding(.horizontal, 8).padding(.vertical, 3)
                        .background(Capsule().fill(Fuel.redDark))
                }

                if !ex.noteText.isEmpty {
                    Text(ex.noteText).font(.caption2).foregroundStyle(Fuel.mute)
                }

                // ---- PESI (modificabili, sincronizzati con iPhone) ----
                Text("PESI").font(.system(size: 10)).bold().foregroundStyle(Fuel.mute).padding(.top, 2)
                weightRow(label: "Ultimo", field: "ultimo", ref: true)
                ForEach(Array(weekFields.enumerated()), id: \.element) { i, f in
                    weightRow(label: "S\(i + 1)", field: f)
                }

                Button { Fuel.tap(.start); showTimer = true } label: {
                    Label("Avvia recupero \(fmt(ex.recuperoSec))", systemImage: "timer")
                        .frame(maxWidth: .infinity)
                }
                .tint(Fuel.red)
                .padding(.top, 4)
            }
            .padding(.horizontal, 2)
        }
        .navigationTitle("\(index)/\(total)")
        .sheet(isPresented: $showTimer) {
            RestTimerView(total: max(ex.recuperoSec, 5))
        }
        .sheet(item: Binding(
            get: { editingField.map { FieldBox(id: $0) } },
            set: { editingField = $0?.id }
        )) { box in
            WeightEditorView(
                titolo: "\(ex.nome)",
                sottotitolo: etichetta(box.id),
                current: editorInitial(box.id)
            ) { nuovo in
                Task { await weights.set(exId: ex.id, field: box.id, value: nuovo) }
            }
        }
    }

    // Riga peso: tocca per modificare.
    private func weightRow(label: String, field: String, ref: Bool = false) -> some View {
        let val = weights.value(exId: ex.id, field: field, base: baseValue(field))
        let changed = weights.has(exId: ex.id, field: field)
        return Button {
            Fuel.tap(.click)
            editingField = field
        } label: {
            HStack {
                Text(label)
                    .font(.caption).bold()
                    .foregroundStyle(ref ? Fuel.red : Fuel.mute)
                    .lineLimit(1)
                    .fixedSize(horizontal: true, vertical: false)
                    .frame(width: 56, alignment: .leading)
                Text(val.isEmpty ? "\u{2014}" : val)
                    .font(.footnote)
                    .foregroundStyle(val.isEmpty ? Fuel.mute : Fuel.text)
                    .lineLimit(1).minimumScaleFactor(0.7)
                Spacer()
                if changed { Image(systemName: "icloud.fill").font(.system(size: 9)).foregroundStyle(Fuel.red) }
                Image(systemName: "pencil").font(.caption2).foregroundStyle(Fuel.mute)
            }
            .padding(8)
            .background(RoundedRectangle(cornerRadius: 8).fill(Fuel.card))
        }
        .buttonStyle(.plain)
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
                .foregroundStyle(accent ? Fuel.red : Fuel.text)
                .lineLimit(2).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(6)
        .background(RoundedRectangle(cornerRadius: 8).fill(Fuel.card))
    }

    // Ultimo peso inserito: settimana popolata piu recente, altrimenti "Ultimo".
    private var lastWeight: String {
        var last = weights.value(exId: ex.id, field: "ultimo", base: ex.ultimo ?? "")
        for i in 1...max(store.settimaneCount, 30) {
            let base = ex.settimane?[String(i)] ?? ""
            let v = weights.value(exId: ex.id, field: "w\(i)", base: base)
            if !v.isEmpty { last = v }
        }
        return last
    }

    // Valore iniziale dell'editor: se il campo e' vuoto parte dall'ultimo peso inserito.
    private func editorInitial(_ field: String) -> String {
        let v = weights.value(exId: ex.id, field: field, base: baseValue(field))
        return v.isEmpty ? lastWeight : v
    }

    private func baseValue(_ field: String) -> String {
        if field == "ultimo" { return ex.ultimo ?? "" }
        if field.hasPrefix("w") {
            let n = String(field.dropFirst())
            return ex.settimane?[n] ?? ""
        }
        return ""
    }

    private func etichetta(_ field: String) -> String {
        if field == "ultimo" { return "Ultimo peso usato" }
        if field.hasPrefix("w") { return "Settimana \(field.dropFirst())" }
        return field
    }

    private func fmt(_ s: Int) -> String {
        s >= 60 ? "\(s / 60):\(String(format: "%02d", s % 60))" : "\(s)s"
    }
}

// Involucro per usare .sheet(item:) con una String.
private struct FieldBox: Identifiable { let id: String }
