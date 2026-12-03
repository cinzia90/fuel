import SwiftUI

// Schermata del giorno di riposo (o "fuori programma").
struct RestView: View {
    let plan: DayPlan
    @ObservedObject var store: Store

    var body: some View {
        List {
            Section {
                VStack(spacing: 6) {
                    Text(plan.icona).font(.system(size: 48))
                    Text(plan.titolo).font(.headline).foregroundStyle(.white)
                    Text("Goditi il recupero \u{1F4AA}")
                        .font(.caption2).foregroundStyle(Fuel.mute)
                }
                .frame(maxWidth: .infinity)
                .listRowBackground(Color.clear)
            }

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
