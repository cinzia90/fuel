import SwiftUI

struct PhoneContentView: View {
    var body: some View {
        VStack(spacing: 24) {
            Image(systemName: "applewatch")
                .font(.system(size: 72, weight: .semibold))
                .foregroundStyle(.tint)
            Text("Fuel")
                .font(.largeTitle).bold()
            Text("Apri **Fuel** sul tuo Apple Watch per seguire allenamento e recuperi.")
                .font(.body)
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
                .padding(.horizontal, 32)
        }
        .padding()
    }
}

#Preview {
    PhoneContentView()
}
