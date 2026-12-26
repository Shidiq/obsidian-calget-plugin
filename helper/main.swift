// CalGet helper: read-only access to macOS Calendar through EventKit.
//
//   calget-helper calendars [--request]
//   calget-helper events --from YYYY-MM-DD --to YYYY-MM-DD [--calendars id,id] [--refresh]
//
// Prints one JSON object to stdout. `--to` is exclusive. Only `--request` may
// show the macOS permission dialog. Notes, attendees and URLs are never read.
import EventKit
import Foundation

struct Failure: Error {
  let code: String
  let message: String
}

func emit(_ object: [String: Any]) {
  // Every value is a string, a bool or a container of those, so this cannot fail.
  let data = try! JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
  FileHandle.standardOutput.write(data + Data("\n".utf8))
}

func option(_ name: String) -> String? {
  let arguments = CommandLine.arguments
  guard let index = arguments.firstIndex(of: name), index + 1 < arguments.count else { return nil }
  return arguments[index + 1]
}

func hasFlag(_ name: String) -> Bool {
  CommandLine.arguments.contains(name)
}

func day(_ name: String) throws -> Date {
  let formatter = DateFormatter()
  formatter.locale = Locale(identifier: "en_US_POSIX")
  formatter.dateFormat = "yyyy-MM-dd"
  // Some time zones skip midnight when daylight saving starts.
  formatter.isLenient = true
  guard let value = option(name), let date = formatter.date(from: value) else {
    throw Failure(code: "internal", message: "\(name) needs a date like 2026-12-27")
  }
  return date
}

func authorize(_ store: EKEventStore) async throws {
  var status = EKEventStore.authorizationStatus(for: .event)
  if status == .notDetermined && hasFlag("--request") {
    _ = try await store.requestFullAccessToEvents()
    status = EKEventStore.authorizationStatus(for: .event)
  }
  switch status {
  case .fullAccess:
    return
  case .notDetermined:
    throw Failure(code: "not_determined", message: "Calendar access has not been requested yet")
  default:
    throw Failure(code: "permission_denied", message: "Full calendar access is not granted")
  }
}

/// Asks the accounts for news and waits briefly for it to arrive.
/// shortcut: a sync slower than 3 s shows up on the next refresh; wait longer if that happens often.
func refresh(_ store: EKEventStore) async {
  let change = Task {
    for await _ in NotificationCenter.default.notifications(named: .EKEventStoreChanged) { return }
  }
  store.refreshSourcesIfNecessary()
  let timeout = Task {
    try? await Task.sleep(for: .seconds(3))
    change.cancel()
  }
  await change.value
  timeout.cancel()
}

func hexColor(_ calendar: EKCalendar) -> String {
  guard let color = calendar.cgColor?.converted(
    to: CGColorSpace(name: CGColorSpace.sRGB)!, intent: .defaultIntent, options: nil),
    let parts = color.components, parts.count >= 3
  else { return "" }
  let bytes = parts.prefix(3).map { Int((min(max($0, 0), 1) * 255).rounded()) }
  return String(format: "#%02x%02x%02x", bytes[0], bytes[1], bytes[2])
}

func statusName(_ status: EKEventStatus) -> String {
  switch status {
  case .confirmed: return "confirmed"
  case .tentative: return "tentative"
  case .canceled: return "canceled"
  default: return "none"
  }
}

func listCalendars(_ store: EKEventStore) -> [[String: Any]] {
  store.calendars(for: .event).map {
    [
      "id": $0.calendarIdentifier,
      "title": $0.title,
      "color": hexColor($0),
      "account": $0.source?.title ?? "",
    ]
  }
}

func listEvents(_ store: EKEventStore) async throws -> [[String: Any]] {
  let from = try day("--from")
  let to = try day("--to")
  if hasFlag("--refresh") { await refresh(store) }

  var calendars: [EKCalendar]?
  if let ids = option("--calendars")?.split(separator: ",").map(String.init) {
    if ids.isEmpty { return [] }
    let selected = store.calendars(for: .event).filter { ids.contains($0.calendarIdentifier) }
    // EventKit would read an empty list as "all calendars".
    if selected.isEmpty {
      throw Failure(code: "internal", message: "None of the selected calendars exist")
    }
    calendars = selected
  }

  let dates = ISO8601DateFormatter()
  let predicate = store.predicateForEvents(withStart: from, end: to, calendars: calendars)
  return store.events(matching: predicate).map {
    [
      "title": $0.title ?? "",
      "start": dates.string(from: $0.startDate),
      "end": dates.string(from: $0.endDate),
      "allDay": $0.isAllDay,
      "location": $0.location ?? "",
      "calendar": $0.calendar?.title ?? "",
      "color": $0.calendar.map(hexColor) ?? "",
      "status": statusName($0.status),
    ]
  }
}

do {
  let command = CommandLine.arguments.dropFirst().first
  guard command == "calendars" || command == "events" else {
    throw Failure(code: "internal", message: "Usage: calget-helper calendars|events")
  }
  let store = EKEventStore()
  try await authorize(store)
  if command == "calendars" {
    emit(["ok": true, "calendars": listCalendars(store)])
  } else {
    emit(["ok": true, "events": try await listEvents(store)])
  }
} catch {
  let failure = error as? Failure ?? Failure(code: "internal", message: "\(error)")
  emit(["ok": false, "error": ["code": failure.code, "message": failure.message]])
  exit(1)
}
