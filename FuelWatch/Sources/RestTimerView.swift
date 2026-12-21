import SwiftUI
import WatchKit

// Timer di recupero: anello che si svuota + numero GRANDE e leggibile + vibrazione a fine.
// Conta col tempo reale (TimelineView) cosi scorre sempre, anche se lo schermo si attenua.
struct RestTimerView: View {
    let total: Int
    @Environment(\.dismiss) private var dismiss

    @State private var endDate = Date()
    @State private var paused = false
    @State private var pausedRemaining = 0
    @State private var didBuzz = false
    @State private var started = false

    init(total: Int) { self.total = total }

    private func remaining(_ now: Date) -> Int {
        if !started { return total }
        if paused { return pausedRemaining }
        return max(0, Int(endDate.timeIntervalSince(now).rounded(.up)))
    }

    var body: some View {
        TimelineView(.periodic(from: Date(), by: 1)) { ctx in
            let rem = remaining(ctx.date)
            let prog = total > 0 ? Double(rem) / Double(total) : 0
            let finished = rem <= 0

            ZStack {
                Fuel.bg.ignoresSafeArea()
                VStack(spacing: 10) {
                    ZStack {
                        Circle().stroke(Fuel.card, lineWidth: 8)
                        Circle()
                            .trim(from: 0, to: prog)
                            .stroke(finished ? Color.green : Fuel.orange,
                                    style: StrokeStyle(lineWidth: 8, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                            .animation(.linear(duration: 1), value: prog)
                        VStack(spacing: 1) {
                            Text(fmt(rem))
                                .font(.system(size: 34, weight: .bold, design: .rounded))
                                .monospacedDigit()
                                .foregroundStyle(Fuel.text)
                                .minimumScaleFactor(0.5)
                                .lineLimit(1)
                            Text(finished ? "pronta!" : "recupero")
                                .font(.caption2)
                                .foregroundStyle(finished ? .green : Fuel.orange)
                        }
                        .padding(18)
                    }
                    .aspectRatio(1, contentMode: .fit)
                    .frame(maxWidth: .infinity)

                    HStack(spacing: 8) {
                        Button { addTime(15) } label: { Text("+15").frame(maxWidth: .infinity) }
                            .tint(Fuel.redDark)
                        Button { togglePause() } label: {
                            Image(systemName: paused ? "play.fill" : "pause.fill").frame(maxWidth: .infinity)
                        }
                        .tint(Fuel.red)
                    }
                }
                .padding(.horizontal, 6)
            }
            .onChange(of: rem) { r in
                if r <= 0 && !didBuzz {
                    didBuzz = true
                    WKInterfaceDevice.current().play(.notification)
                }
            }
        }
        .navigationTitle("Recupero")
        .onAppear {
            if !started { endDate = Date().addingTimeInterval(TimeInterval(total)); started = true }
        }
    }

    private func togglePause() {
        Fuel.tap(.click)
        if paused {
            endDate = Date().addingTimeInterval(TimeInterval(pausedRemaining)); paused = false
        } else {
            pausedRemaining = remaining(Date()); paused = true
        }
    }

    private func addTime(_ s: Int) {
        Fuel.tap(.click)
        didBuzz = false
        if paused { pausedRemaining += s } else { endDate = endDate.addingTimeInterval(TimeInterval(s)) }
    }

    private func fmt(_ s: Int) -> String { String(format: "%d:%02d", s / 60, s % 60) }
}
