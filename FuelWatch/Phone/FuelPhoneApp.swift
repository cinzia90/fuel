import SwiftUI

// App iPhone "contenitore": serve solo per poter pubblicare su App Store/TestFlight.
// La vera app e' quella sull'Apple Watch.
@main
struct FuelPhoneApp: App {
    var body: some Scene {
        WindowGroup {
            PhoneContentView()
        }
    }
}
