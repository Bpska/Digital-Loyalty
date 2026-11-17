import WidgetKit
import SwiftUI

// MARK: - Timeline Entry
struct HeyLaneEntry: TimelineEntry {
    let date: Date
    let points: Int
    let nextReward: String
}

// MARK: - Timeline Provider
struct HeyLaneTimelineProvider: TimelineProvider {
    // App Group identifier shared with Flutter HomeWidget plugin
    private let appGroupId = "group.in.heylane.app"

    func placeholder(in context: Context) -> HeyLaneEntry {
        HeyLaneEntry(date: Date(), points: 340, nextReward: "Free coffee in 3 visits")
    }

    func getSnapshot(in context: Context, completion: @escaping (HeyLaneEntry) -> Void) {
        let entry = readEntryFromUserDefaults()
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<HeyLaneEntry>) -> Void) {
        let currentEntry = readEntryFromUserDefaults()

        // Refresh every 30 minutes
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date().addingTimeInterval(1800)
        let timeline = Timeline(entries: [currentEntry], policy: .after(nextUpdate))
        completion(timeline)
    }

    private func readEntryFromUserDefaults() -> HeyLaneEntry {
        let userDefaults = UserDefaults(suiteName: appGroupId)
        let points = userDefaults?.integer(forKey: "points") ?? 0
        let nextReward = userDefaults?.string(forKey: "next_reward") ?? "Free coffee in 3 visits"

        return HeyLaneEntry(
            date: Date(),
            points: points,
            nextReward: nextReward.isEmpty ? "Free coffee in 3 visits" : nextReward
        )
    }
}

// MARK: - Colors
extension Color {
    // Brand Colors:
    // Background dark green #0B3328
    // Action green #0CA268
    // Text white #FFFFFF
    static let heyLaneDarkGreen = Color(red: 11/255.0, green: 51/255.0, blue: 40/255.0)
    static let heyLaneActionGreen = Color(red: 12/255.0, green: 162/255.0, blue: 104/255.0)
    static let heyLaneWhite = Color.white
    static let heyLaneSoftWhite = Color.white.opacity(0.7)
}

// MARK: - Widget Views
struct HeyLaneWidgetEntryView: View {
    var entry: HeyLaneTimelineProvider.Entry
    @Environment(\.widgetFamily) var family

    var body: some View {
        switch family {
        case .systemSmall:
            smallWidgetView
        default:
            mediumWidgetView
        }
    }

    // Medium Widget Layout (2x1 ratio)
    var mediumWidgetView: some View {
        HStack(spacing: 12) {
            // Points and Next Reward Column (Deep link to heylane://rewards)
            Link(destination: URL(string: "heylane://rewards")!) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("HeyLane Points")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundColor(.heyLaneSoftWhite)

                    Text("\(entry.points)")
                        .font(.system(size: 32, weight: .bold, design: .rounded))
                        .foregroundColor(.heyLaneActionGreen)

                    Text(entry.nextReward)
                        .font(.system(size: 11, weight: .regular))
                        .foregroundColor(.heyLaneWhite)
                        .lineLimit(1)
                }
            }

            Spacer(minLength: 8)

            // Scan QR Button (Deep link to heylane://scan)
            Link(destination: URL(string: "heylane://scan")!) {
                HStack(spacing: 6) {
                    Image(systemName: "qrcode.viewfinder")
                        .font(.system(size: 14, weight: .bold))
                    Text("Scan QR")
                        .font(.system(size: 13, weight: .bold))
                }
                .foregroundColor(.heyLaneWhite)
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(Color.heyLaneActionGreen)
                .cornerRadius(12)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.heyLaneDarkGreen)
    }

    // Small Widget Layout
    var smallWidgetView: some View {
        VStack(alignment: .leading, spacing: 6) {
            Link(destination: URL(string: "heylane://rewards")!) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("HeyLane Points")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundColor(.heyLaneSoftWhite)

                    Text("\(entry.points)")
                        .font(.system(size: 26, weight: .bold, design: .rounded))
                        .foregroundColor(.heyLaneActionGreen)

                    Text(entry.nextReward)
                        .font(.system(size: 10, weight: .regular))
                        .foregroundColor(.heyLaneWhite)
                        .lineLimit(1)
                }
            }

            Spacer(minLength: 4)

            Link(destination: URL(string: "heylane://scan")!) {
                HStack {
                    Spacer()
                    Text("Scan QR")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundColor(.heyLaneWhite)
                    Spacer()
                }
                .padding(.vertical, 6)
                .background(Color.heyLaneActionGreen)
                .cornerRadius(8)
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.heyLaneDarkGreen)
    }
}

// MARK: - Widget Definition
@main
struct HeyLaneWidget: Widget {
    let kind: String = "HeyLaneWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: HeyLaneTimelineProvider()) { entry in
            HeyLaneWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("HeyLane Points")
        .description("Track your HeyLane points balance and quickly scan QR codes.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}
