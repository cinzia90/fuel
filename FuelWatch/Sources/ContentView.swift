import SwiftUI

struct ContentView: View {
    @StateObject private var store = Store()
    @StateObject private var weights = WeightStore()
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        NavigationStack {
            ZStack {
                Fuel.bg.ignoresSafeArea()
                Fuel.ambient.ignoresSafeArea()
                content
            }
            .navigationTitle("\u{1F525} Fuel")
        }
        .tint(Fuel.red)
        .task { await reload() }
        .onChange(of: scenePhase) { phase in
            if phase == .active { Task { await reload() } }
        }
    }

    private func reload() async {
        weights.owner = store.code
        HealthManager.shared.requestAuth { _ in HealthManager.shared.readTodaySteps() }
        async let a: Void = store.load()
        async let b: Void = weights.fetch()
        _ = await (a, b)
    }

    @ViewBuilder
    private var content: some View {
        if store.loading && store.allenamento == nil && store.alimentazione == nil {
            ProgressView().tint(Fuel.red)
        } else if store.allenamento != nil || store.alimentazione != nil {
            HomeView(store: store, weights: weights)
        } else if let e = store.error {
            Button { Task { await reload() } } label: {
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
