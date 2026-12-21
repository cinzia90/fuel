import SwiftUI
import WatchKit

// Colori ufficiali Fuel (dalla PWA: --primary #e11d38, --primary-dark #b30d27, --bg #0b0b0c).
enum Fuel {
    // Palette "Fiamma": nero + rosso -> arancio + ambra.
    static let red     = Color(red: 0xE1/255.0, green: 0x1D/255.0, blue: 0x38/255.0)
    static let redDark = Color(red: 0xB3/255.0, green: 0x0D/255.0, blue: 0x27/255.0)
    static let orange  = Color(red: 0xFF/255.0, green: 0x6A/255.0, blue: 0x00/255.0) // accento fiamma
    static let amber   = Color(red: 0xFF/255.0, green: 0xB0/255.0, blue: 0x20/255.0) // record / spunte
    static let ember   = Color(red: 0x6E/255.0, green: 0x0A/255.0, blue: 0x1A/255.0) // giorno B (brace)
    static let bg      = Color(red: 0x0B/255.0, green: 0x0B/255.0, blue: 0x0C/255.0)
    static let card    = Color(red: 0x1F/255.0, green: 0x1F/255.0, blue: 0x24/255.0)
    static let mute    = Color(red: 0xAD/255.0, green: 0xAD/255.0, blue: 0xB6/255.0)

    static let cardHi  = Color(red: 0x2A/255.0, green: 0x2A/255.0, blue: 0x31/255.0) // alto box

    // --- Gradienti fiamma (badge, numeri, tasti principali) ---
    static let redGrad = LinearGradient(colors: [orange, red],
                                        startPoint: .topLeading, endPoint: .bottomTrailing)
    // Box con lieve profondità: un filo più chiaro in alto che sfuma nella card.
    static let cardGrad = LinearGradient(colors: [cardHi, card],
                                         startPoint: .top, endPoint: .bottom)
    // Sfondo ambientale: alone fiamma in alto che sfuma nel nero.
    static let ambient = RadialGradient(colors: [orange.opacity(0.16), Color.clear],
                                        center: .top, startRadius: 0, endRadius: 190)
    // Badge giorno: A (alto) = fiamma rosso->arancio; B (basso) = brace scura.
    static func dayGrad(_ alto: Bool) -> LinearGradient {
        alto
        ? LinearGradient(colors: [red, orange], startPoint: .leading, endPoint: .trailing)
        : LinearGradient(colors: [redDark, ember], startPoint: .leading, endPoint: .trailing)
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
}
