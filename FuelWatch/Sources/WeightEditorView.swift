import SwiftUI

// Editor peso per Apple Watch: gira la CORONA per cambiare il numero,
// oppure usa i pulsanti. Salva nel cloud (si vede su iPhone).
struct WeightEditorView: View {
    let titolo: String
    let sottotitolo: String
    let current: String
    let onSave: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var val: Double = 0
    @State private var crown: Double = 0

    init(titolo: String, sottotitolo: String, current: String, onSave: @escaping (String) -> Void) {
        self.titolo = titolo
        self.sottotitolo = sottotitolo
        self.current = current
        self.onSave = onSave
        let start = Self.firstNumber(current)
        _val = State(initialValue: start)
        _crown = State(initialValue: start)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                Text(titolo).font(.caption).foregroundStyle(.white)
                    .lineLimit(2).multilineTextAlignment(.center)
                Text(sottotitolo).font(.caption2).foregroundStyle(Fuel.mute)

                Text(format(val))
                    .font(.system(size: 44, weight: .bold, design: .rounded))
                    .foregroundStyle(Fuel.red)
                    .monospacedDigit()
                Text("kg \u{00B7} gira la corona").font(.system(size: 9)).foregroundStyle(Fuel.mute)

                HStack(spacing: 8) {
                    Button { setVal(val - 2.5) } label: { Text("\u{2212}2.5").frame(maxWidth: .infinity) }
                        .tint(Fuel.redDark)
                    Button { setVal(val + 2.5) } label: { Text("+2.5").frame(maxWidth: .infinity) }
                        .tint(Fuel.red)
                }

                Button {
                    onSave(format(val))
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
        .focusable(true)
        .digitalCrownRotation($crown, from: 0, through: 500, by: 0.5,
                              sensitivity: .medium, isContinuous: false,
                              isHapticFeedbackEnabled: true)
        .onChange(of: crown) { newVal in
            val = (newVal * 2).rounded() / 2   // passo 0,5
        }
        .navigationTitle("Peso")
    }

    private func setVal(_ v: Double) {
        let clamped = min(max(v, 0), 500)
        val = clamped
        crown = clamped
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
    private func format(_ v: Double) -> String {
        if v == v.rounded() { return String(Int(v)) }
        return String(format: "%.1f", v).replacingOccurrences(of: ".", with: ",")
    }
}
