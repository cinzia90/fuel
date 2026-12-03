import SwiftUI

// Imposta il codice cliente (collega la Watch alla scheda giusta).
struct SettingsView: View {
    @ObservedObject var store: Store
    @Environment(\.dismiss) private var dismiss
    @State private var draft: String = ""

    var body: some View {
        List {
            Section("Il tuo codice") {
                TextField("codice", text: $draft)
                    .textInputAutocapitalization(.never)
            }

            Button {
                store.code = draft.trimmingCharacters(in: .whitespaces).lowercased()
                Task { await store.load() }
                dismiss()
            } label: {
                Label("Salva e aggiorna", systemImage: "checkmark")
                    .frame(maxWidth: .infinity)
            }
            .tint(Fuel.red)

            Text("Il codice collega la Watch alla tua scheda.\nCinzia = \"cinzia\". Ogni cliente usa il proprio codice.")
                .font(.caption2).foregroundStyle(Fuel.mute)
        }
        .navigationTitle("Codice")
        .onAppear { draft = store.code }
    }
}
