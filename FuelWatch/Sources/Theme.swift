import SwiftUI

// Colori ufficiali Fuel (dalla PWA: --primary #e11d38, --primary-dark #b30d27, --bg #0b0b0c).
enum Fuel {
    static let red     = Color(red: 0xE1/255.0, green: 0x1D/255.0, blue: 0x38/255.0)
    static let redDark = Color(red: 0xB3/255.0, green: 0x0D/255.0, blue: 0x27/255.0)
    static let blue    = Color(red: 0x5B/255.0, green: 0x8C/255.0, blue: 0xFF/255.0) // giorno B (basso)
    static let bg      = Color(red: 0x0B/255.0, green: 0x0B/255.0, blue: 0x0C/255.0)
    static let card    = Color(red: 0x1F/255.0, green: 0x1F/255.0, blue: 0x24/255.0)
    static let mute    = Color(red: 0xAD/255.0, green: 0xAD/255.0, blue: 0xB6/255.0)
}
