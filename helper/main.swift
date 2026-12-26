// CalGet helper, Phase 0 probe: read-only check that EventKit access works.
// Prints one JSON object to stdout.
// Reports counts only, never event contents.
import EventKit
import Foundation

func statusName(_ status: EKAuthorizationStatus) -> String {
  switch status {
  case .notDetermined: return "not_determined"
  case .restricted: return "restricted"
  case .denied: return "denied"
  case .fullAccess: return "full_access"
  case .writeOnly: return "write_only"
  @unknown default: return "unknown"
  }
}

func emit(_ object: [String: Any]) -> Never {
  do {
    let data = try JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
    FileHandle.standardOutput.write(data + Data("\n".utf8))
  } catch {
    FileHandle.standardError.write(Data("\(error)\n".utf8))
    exit(2)
  }
  exit(object["ok"] as? Bool == true ? 0 : 1)
}

func fail(_ code: String, _ message: String, before: EKAuthorizationStatus) -> Never {
  emit([
    "ok": false,
    "error": ["code": code, "message": message],
    "statusBefore": statusName(before),
    "statusAfter": statusName(EKEventStore.authorizationStatus(for: .event)),
  ])
}

let store = EKEventStore()
let before = EKEventStore.authorizationStatus(for: .event)

do {
  guard try await store.requestFullAccessToEvents() else {
    let after = EKEventStore.authorizationStatus(for: .event)
    fail(
      after == .notDetermined ? "not_determined" : "permission_denied",
      "Full calendar access was not granted", before: before)
  }
} catch {
  fail("internal", "\(error)", before: before)
}

let calendars = store.calendars(for: .event)
let start = Calendar.current.startOfDay(for: Date())
let end = Calendar.current.date(byAdding: .day, value: 7, to: start)!
let events = store.events(
  matching: store.predicateForEvents(withStart: start, end: end, calendars: nil))

emit([
  "ok": true,
  "statusBefore": statusName(before),
  "statusAfter": statusName(EKEventStore.authorizationStatus(for: .event)),
  "calendarCount": calendars.count,
  "eventCountNext7Days": events.count,
  "recurringCountNext7Days": events.filter(\.hasRecurrenceRules).count,
])
