import XCTest

final class StandDragUITests: XCTestCase {
    @MainActor
    func testShelfDrags() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.buttons["Empty bowl"].waitForExistence(timeout: 90), "Expected the fruit stand")
        let fruit = ["Strawberry", "Blueberry", "Peach", "Grape", "Lemon", "Pear"]

        // Query one consistent screen after each gesture. Looking up each
        // button separately can repeatedly wait for the idle animation loop.
        func buttons() throws -> [String: XCUIElementSnapshot] {
            var result = [String: XCUIElementSnapshot]()
            func visit(_ element: XCUIElementSnapshot) {
                if element.elementType == .button { result[element.label] = element }
                for child in element.children { visit(child) }
            }
            visit(try app.snapshot())
            return result
        }
        let initial = try buttons()
        let origin = app.coordinate(withNormalizedOffset: .zero)
        func point(_ name: String, x: CGFloat = 0.5, y: CGFloat = 0.5) throws -> XCUICoordinate {
            // Use the original shelf and bowl coordinates, just like a
            // player. These targets stay put while the illustration moves.
            let rect = try XCTUnwrap(initial[name]).frame
            return origin.withOffset(CGVector(dx: rect.minX + rect.width * x,
                                              dy: rect.minY + rect.height * y))
        }
        func verify(_ expected: Set<String>, _ caption: String) throws {
            let expectedBowl = expected.isEmpty ? "Empty bowl" : "Start mashing"
            let until = Date().addingTimeInterval(15)
            var found = Set<String>()
            var screen = [String: XCUIElementSnapshot]()
            repeat {
                Thread.sleep(forTimeInterval: 0.4)
                screen = try buttons()
                found = Set(fruit.filter { screen[$0]?.isSelected == true })
                if found == expected && screen[expectedBowl] != nil { break }
            } while Date() < until
            let evidence = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            evidence.name = caption
            evidence.lifetime = .keepAlways
            add(evidence)
            XCTAssertEqual(found, expected, caption)
            XCTAssertNotNil(screen[expectedBowl], caption)
            XCTAssertNil(screen["Squish the fruit"], "Drop unexpectedly started mashing")
        }
        func drag(_ name: String, to target: String = "Empty bowl", x: CGFloat, slow: Bool) throws {
            let start = try point(name, y: 0.55)
            let end = try point(target, x: x, y: 0.42)
            start.press(forDuration: slow ? 0.35 : 0.06, thenDragTo: end,
                        withVelocity: slow ? .slow : .fast, thenHoldForDuration: slow ? 0.45 : 0)
        }

        // Releasing on a different fruit must not select either one.
        try drag("Strawberry", to: "Blueberry", x: 0.5, slow: true)
        try verify([], "Miss")
        var selected = Set<String>()
        for (batch, names) in [["Strawberry", "Lemon", "Pear"], ["Grape", "Peach", "Blueberry"]].enumerated() {
            for (i, name) in names.enumerated() {
                try drag(name, x: 0.25 + CGFloat(i) * 0.25, slow: (batch + i) % 2 == 0)
                selected.insert(name)
                try verify(selected, "Dropped \(name)")
                if name == "Strawberry" {
                    try point(name).tap()
                    try verify([], "Returned strawberry")
                    try point(name).tap()
                    try verify(selected, "Tapped strawberry")
                }
            }
            if batch == 0 {
                try drag("Grape", x: 0.5, slow: true)
                try verify(selected, "Bowl full")
                for name in names { try point(name).tap() }
                selected.removeAll()
                try verify(selected, "All three returned")
            }
        }
        app.terminate()
    }
}
