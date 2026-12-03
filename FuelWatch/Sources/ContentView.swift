import SwiftUI

struct ContentView: View {
    @StateObject private var store = Store()
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        NavigationStack {
            ZStack {
                Fuel.bg.ignoresSafeArea()
                content
            }
            .navigationTitle("Fuel")
        }
        .tint(Fuel.red)
        .task { await store.load() }
        .onChange(of: scenePhase) { phase in
            // quando torni sull'app, ricarica (cosi vedi sempre il giorno giusto)
            if phase == .active { Task { await store.load() } }
        }
    }

    @ViewBuilder
    private var content: some View {
        if store.loading && store.plan == nil {
            ProgressView().tint(Fuel.red)
        } else if let p = store.plan {
            if p.riposo {
                RestView(plan: p, store: store)
            } else {
                WorkoutView(plan: p, store: store)
            }
        } else if let e = store.error {
            Button { Task { await store.load() } } label: {
                VStack(spacing: 8) {
                    Image(systemName: "arrow.clockwise")
                        .font(.title2).foregroundStyle(Fuel.red)
                    Text(e).font(.footnote).multilineTextAlignment(.center)
                        .foregroundStyle(Fuel.mute)
                }
            }
            .buttonStyle(.plain)
        } else {
            Color.clear
        }
    }
}
