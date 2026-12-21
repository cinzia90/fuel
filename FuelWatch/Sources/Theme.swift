import SwiftUI
import WatchKit

// Colori ufficiali Fuel (dalla PWA: --primary #e11d38, --primary-dark #b30d27, --bg #0b0b0c).
enum Fuel {
    static let red     = Color(red: 0xE1/255.0, green: 0x1D/255.0, blue: 0x38/255.0)
    static let redDark = Color(red: 0xB3/255.0, green: 0x0D/255.0, blue: 0x27/255.0)
    static let blue    = Color(red: 0x5B/255.0, green: 0x8C/255.0, blue: 0xFF/255.0) // giorno B (basso)
    static let bg      = Color(red: 0x0B/255.0, green: 0x0B/255.0, blue: 0x0C/255.0)
    static let card    = Color(red: 0x1F/255.0, green: 0x1F/255.0, blue: 0x24/255.0)
    static let mute    = Color(red: 0xAD/255.0, green: 0xAD/255.0, blue: 0xB6/255.0)

    // --- Gradienti (effetto "vivo" sui badge e sui tasti principali) ---
    static let redGrad = LinearGradient(colors: [red, redDark],
                                        startPoint: .topLeading, endPoint: .bottomTrailing)
    // Badge giorno: rosso (A/alto) o blu (B/basso).
    static func dayGrad(_ alto: Bool) -> LinearGradient {
        alto
        ? LinearGradient(colors: [red, redDark], startPoint: .leading, endPoint: .trailing)
        : LinearGradient(colors: [blue, blue.opacity(0.55)], startPoint: .leading, endPoint: .trailing)
    }

    // --- Vibrazione (feedback aptico): un unico punto, così è coerente ovunque ---
    static func tap(_ type: WKHapticType = .click) {
        WKInterfaceDevice.current().play(type)
    }
}

extension View {
    // Applica .symbolEffect(.bounce) solo dove il sistema lo supporta (watchOS 10+),
    // altrimenti non fa nulla: così il build resta sicuro col target watchOS 9.
    @ViewBuilder
    func bounce<E: Equatable>(on value: E) -> some View {
        if #available(watchOS 10.0, *) {
            self.symbolEffect(.bounce, value: value)
        } else {
            self
        }
    }

    // Battito che "pulsa" (solo watchOS 10+), altrimenti niente: build sicuro.
    @ViewBuilder
    func pulse(active: Bool) -> some View {
        if #available(watchOS 10.0, *) {
            self.symbolEffect(.pulse, isActive: active)
        } else {
            self
        }
    }
}
