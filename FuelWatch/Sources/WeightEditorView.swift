import SwiftUI

// Editor peso per Apple Watch: TOCCA il campo e scrivi col tastierino (o detta),
// oppure usa i pulsanti −2.5 / +2.5. Salva nel cloud (si vede su iPhone).
// Niente corona qui: su watchOS la corona serve a scorrere la pagina.
struct WeightEditorView: View {
    let titolo: String
    let sottotitolo: String
    let current: String
    let onSave: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var text: String

    init(titolo: String, sottotitolo: String, current: String, onSave: @escaping (String) -> Void) {
        self.titolo = titolo
        self.sottotitolo = sottotitolo
        self.current = current
        self.onSave = onSave
        _text = State(initialValue: current)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                Text(titolo).font(.caption).foregroundStyle(.white)
                    .lineLimit(2).multilineTextAlignment(.center)
                Text(sottotitolo).font(.caption2).foregroundStyle(Fuel.mute)

                // Campo scrivibile: tocca per aprire il tastierino / dettatura.
                TextField("peso", text: $text)
                    .font(.system(size: 26, weight: .bold, design: .rounded))
                    .multilineTextAlignment(.center)
                    .foregroundStyle(Fuel.red)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity)
                    .background(RoundedRectangle(cornerRadius: 12).fill(Fuel.cardGrad))
                Text("tocca per scrivere il peso").font(.system(size: 9)).foregroundStyle(Fuel.mute)

                HStack(spacing: 8) {
                    Button { nudge(-2.5) } label: { Text("\u{2212}2.5").frame(maxWidth: .infinity) }
                        .tint(Fuel.redDark)
                    Button { nudge(2.5) } label: { Text("+2.5").frame(maxWidth: .infinity) }
                        .tint(Fuel.red)
                }

                Button {
                    Fuel.tap(.success)
                    onSave(text.trimmingCharacters(in: .whitespaces))
                    dismiss()
                } label: {
                    Label("Salva", systemImage: "checkmark").frame(maxWidth: .infinity)
                }
                .tint(Fuel.red)

                Button(role: .destructive) {
                    onSave("")
                    dismiss()
                } label: {
                    Text("Svuota").frame(maxWidth: .infinity)
                }
            }
            .padding(.horizontal, 4)
        }
        .navigationTitle("Peso")
    }

    // Aggiusta il primo numero presente nel testo (comodo per cambi rapidi).
    private func nudge(_ delta: Double) {
        Fuel.tap(delta > 0 ? .click : .directionDown)
        let n = max(0, Self.firstNumber(text) + delta)
        text = Self.format(n)
    }

    // "142,5" / "142.5" / "140 150" -> primo numero come Double.
    private static func firstNumber(_ s: String) -> Double {
        let cleaned = s.replacingOccurrences(of: ",", with: ".")
        var num = ""
        for ch in cleaned {
            if ch.isNumber || (ch == "." && !num.contains(".")) { num.append(ch) }
            else if !num.isEmpty { break }
        }
        return Double(num) ?? 0
    }

    // Intero senza decimali, mezzo con virgola (stile italiano): 140 / 142,5
    private static func format(_ v: Double) -> String {
        if v == v.rounded() { return String(Int(v)) }
        return String(format: "%.1f", v).replacingOccurrences(of: ".", with: ",")
    }
}
