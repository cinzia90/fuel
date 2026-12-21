import SwiftUI
import WatchKit

// Colori ufficiali Fuel (dalla PWA: --primary #e11d38, --primary-dark #b30d27, --bg #0b0b0c).
enum Fuel {
    // Palette elegante: un solo accento rosso raffinato + oro tenue. Niente arancio.
    static let red     = Color(red: 0xCF/255.0, green: 0x24/255.0, blue: 0x40/255.0)
    static let redDark = Color(red: 0x9C/255.0, green: 0x1B/255.0, blue: 0x30/255.0)
    static let orange  = Color(red: 0xCF/255.0, green: 0x24/255.0, blue: 0x40/255.0) // (compat) = rosso
    static let amber   = Color(red: 0xC8/255.0, green: 0xA2/255.0, blue: 0x4B/255.0) // oro tenue: record / spunte
    static let gold    = Color(red: 0xC8/255.0, green: 0xA2/255.0, blue: 0x4B/255.0)
    static let goldDark = Color(red: 0x8E/255.0, green: 0x71/255.0, blue: 0x2E/255.0)
    static let bg      = Color(red: 0x0C/255.0, green: 0x0C/255.0, blue: 0x0E/255.0)
    static let card    = Color(red: 0x1B/255.0, green: 0x1C/255.0, blue: 0x21/255.0) // box grafite pulito
    static let mute    = Color(red: 0x8C/255.0, green: 0x8C/255.0, blue: 0x96/255.0)
    static let text    = Color(red: 0xED/255.0, green: 0xED/255.0, blue: 0xF1/255.0) // bianco morbido

    // --- Accenti sobri (badge giorno, numeri esercizio) ---
    static let redGrad = LinearGradient(colors: [red, redDark],
                                        startPoint: .topLeading, endPoint: .bottomTrailing)
    // Sfondo ambientale: alone rosso molto tenue in alto.
    static let ambient = RadialGradient(colors: [red.opacity(0.07), Color.clear],
                                        center: .top, startRadius: 0, endRadius: 190)
    // Badge giorno: A (alto) = rosso raffinato; B (basso) = grafite neutro (niente giallo).
    static let slate     = Color(red: 0x2A/255.0, green: 0x2B/255.0, blue: 0x31/255.0)
    static let slateDark = Color(red: 0x1B/255.0, green: 0x1C/255.0, blue: 0x21/255.0)
    static func dayGrad(_ alto: Bool) -> LinearGradient {
        alto
        ? LinearGradient(colors: [red, redDark], startPoint: .leading, endPoint: .trailing)
        : LinearGradient(colors: [slate, slateDark], startPoint: .leading, endPoint: .trailing)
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
