import Foundation
import HealthKit

// Ponte con Salute (HealthKit). TUTTO e' difensivo: se Salute non e' disponibile
// o il permesso manca, i metodi non fanno nulla e l'app continua a funzionare.
final class HealthManager: NSObject, ObservableObject {
    static let shared = HealthManager()
    private let store = HKHealthStore()

    @Published var running = false
    @Published var heartRate: Double = 0        // bpm
    @Published var activeEnergy: Double = 0      // kcal
    @Published var workoutStart: Date?
    @Published var steps: Int = 0

    private var session: HKWorkoutSession?
    private var builder: HKLiveWorkoutBuilder?

    var available: Bool { HKHealthStore.isHealthDataAvailable() }

    // Tipi da leggere / scrivere.
    private var shareTypes: Set<HKSampleType> {
        var s: Set<HKSampleType> = [HKObjectType.workoutType()]
        if let w = HKObjectType.quantityType(forIdentifier: .dietaryWater) { s.insert(w) }
        if let e = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) { s.insert(e) }
        return s
    }
    private var readTypes: Set<HKObjectType> {
        var s = Set<HKObjectType>()
        let ids: [HKQuantityTypeIdentifier] = [.heartRate, .activeEnergyBurned, .stepCount]
        for id in ids {
            if let t = HKObjectType.quantityType(forIdentifier: id) { s.insert(t) }
        }
        return s
    }

    // Chiede il permesso (la prima volta mostra la schermata di Salute).
    func requestAuth(_ completion: ((Bool) -> Void)? = nil) {
        guard available else { completion?(false); return }
        store.requestAuthorization(toShare: shareTypes, read: readTypes) { ok, _ in
            DispatchQueue.main.async { completion?(ok) }
        }
    }

    // --- Passi di oggi (li legge dall'orologio) ---
    func readTodaySteps() {
        guard available, let type = HKObjectType.quantityType(forIdentifier: .stepCount) else { return }
        let start = Calendar.current.startOfDay(for: Date())
        let pred = HKQuery.predicateForSamples(withStart: start, end: Date(), options: .strictStartDate)
        let q = HKStatisticsQuery(quantityType: type, quantitySamplePredicate: pred, options: .cumulativeSum) { _, stats, _ in
            let v = stats?.sumQuantity()?.doubleValue(for: .count()) ?? 0
            DispatchQueue.main.async { self.steps = Int(v) }
        }
        store.execute(q)
    }

    // --- Acqua in Salute (quando segni +250/+500 sul Watch) ---
    func saveWater(ml: Double) {
        guard available, ml > 0, let type = HKObjectType.quantityType(forIdentifier: .dietaryWater) else { return }
        let qty = HKQuantity(unit: HKUnit.literUnit(with: .milli), doubleValue: ml)
        let sample = HKQuantitySample(type: type, quantity: qty, start: Date(), end: Date())
        store.save(sample) { _, _ in }
    }

    // --- Allenamento reale (battito live + calorie + chiude gli anelli) ---
    func start(_ activity: HKWorkoutActivityType) {
        guard available, session == nil else { return }
        let config = HKWorkoutConfiguration()
        config.activityType = activity
        config.locationType = .indoor
        do {
            let s = try HKWorkoutSession(healthStore: store, configuration: config)
            let b = s.associatedWorkoutBuilder()
            b.dataSource = HKLiveWorkoutDataSource(healthStore: store, workoutConfiguration: config)
            s.delegate = self
            b.delegate = self
            session = s
            builder = b
            let now = Date()
            s.startActivity(with: now)
            b.beginCollection(withStart: now) { _, _ in }
            DispatchQueue.main.async {
                self.workoutStart = now
                self.running = true
                self.heartRate = 0
                self.activeEnergy = 0
            }
        } catch {
            session = nil; builder = nil
        }
    }

    func end() {
        session?.end()   // il resto avviene nel delegate (.ended)
    }
}

extension HealthManager: HKWorkoutSessionDelegate {
    func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState,
                        from fromState: HKWorkoutSessionState, date: Date) {
        if toState == .ended {
            builder?.endCollection(withEnd: date) { [weak self] _, _ in
                self?.builder?.finishWorkout { _, _ in
                    DispatchQueue.main.async {
                        self?.session = nil
                        self?.builder = nil
                    }
                }
            }
            DispatchQueue.main.async {
                self.running = false
                self.workoutStart = nil
            }
        }
    }

    func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
        DispatchQueue.main.async {
            self.running = false
            self.workoutStart = nil
            self.session = nil
            self.builder = nil
        }
    }
}

extension HealthManager: HKLiveWorkoutBuilderDelegate {
    func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}

    func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
        for type in collectedTypes {
            guard let q = type as? HKQuantityType, let stats = workoutBuilder.statistics(for: q) else { continue }
            if q.identifier == HKQuantityTypeIdentifier.heartRate.rawValue {
                let unit = HKUnit.count().unitDivided(by: .minute())
                let v = stats.mostRecentQuantity()?.doubleValue(for: unit) ?? 0
                DispatchQueue.main.async { self.heartRate = v }
            } else if q.identifier == HKQuantityTypeIdentifier.activeEnergyBurned.rawValue {
                let v = stats.sumQuantity()?.doubleValue(for: .kilocalorie()) ?? 0
                DispatchQueue.main.async { self.activeEnergy = v }
            }
        }
    }
}
