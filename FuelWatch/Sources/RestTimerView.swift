import SwiftUI
import WatchKit

// Timer di recupero con anello che si svuota (rosso Fuel) + vibrazione a fine.
struct RestTimerView: View {
    let total: Int
    @Environment(\.dismiss) private var dismiss
    @State private var remaining: Int
    @State private var running = true
    @State private var finished = false

    private let tick = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    init(total: Int) {
        self.total = total
        _remaining = State(initialValue: total)
    }

    private var progress: Double {
        total > 0 ? Double(remaining) / Double(total) : 0
    }

    var body: some View {
        ZStack {
            Fuel.bg.ignoresSafeArea()
            VStack(spacing: 8) {
                // Anello grande e quadrato: si adatta alla larghezza, il numero sta dentro.
                ZStack {
                    Circle().stroke(Fuel.card, lineWidth: 9)
                    Circle()
                        .trim(from: 0, to: progress)
                        .stroke(finished ? Color.green : Fuel.red,
                                style: StrokeStyle(lineWidth: 9, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .animation(.linear(duration: 0.3), value: progress)
                    VStack(spacing: 0) {
                        Text(fmt(remaining))
                            .font(.system(size: 30, weight: .bold, design: .rounded))
                            .foregroundStyle(.white)
                            .monospacedDigit()
                            .minimumScaleFactor(0.6)
                            .lineLimit(1)
                        Text(finished ? "pronta!" : "recupero")
                            .font(.caption2)
                            .foregroundStyle(finished ? .green : Fuel.red)
                    }
                    .padding(22)   // tiene il testo lontano dall'anello
                }
                .aspectRatio(1, contentMode: .fit)
                .frame(maxWidth: .infinity)
                .padding(.horizontal, 10)

                HStack(spacing: 8) {
                    Button { remaining += 15 } label: {
                        Text("+15").frame(maxWidth: .infinity)
                    }
                    .tint(Fuel.redDark)

                    Button { running.toggle() } label: {
                        Image(systemName: running ? "pause.fill" : "play.fill")
                            .frame(maxWidth: .infinity)
                    }
                    .tint(Fuel.red)
                }
            }
            .padding(.horizontal, 4)
        }
        .navigationTitle("Recupero")
        .onReceive(tick) { _ in
            guard running, remaining > 0 else { return }
            remaining -= 1
            if remaining == 0 {
                running = false
                finished = true
                WKInterfaceDevice.current().play(.notification)
            }
        }
    }

    private func fmt(_ s: Int) -> String {
        String(format: "%d:%02d", s / 60, s % 60)
    }
}
