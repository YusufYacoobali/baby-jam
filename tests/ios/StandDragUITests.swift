import XCTest

final class StandDragUITests: XCTestCase {
    @MainActor
    func testShelfDrags() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()

        let empty = app.buttons["Empty bowl"]
        let filled = app.buttons["Start mashing"]
        XCTAssertTrue(empty.waitForExistence(timeout: 30), "Expected the fruit stand")
        let names = ["Strawberry", "Blueberry", "Peach", "Grape", "Lemon", "Pear"]

        func check(_ name: String, selected: Bool) {
            let button = app.buttons[name]
            XCTAssertTrue(button.wait(for: \.isSelected, toEqual: selected, timeout: 3),
                          "\(name) selection should be \(selected)")
        }
        func drag(_ name: String, to target: XCUIElement, x: CGFloat, slow: Bool) {
            let source = app.buttons[name]
            XCTAssertTrue(source.isHittable, "Cannot reach \(name)")
            XCTAssertTrue(target.isHittable, "Missing drop target")
            let start = source.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.55))
            let end = target.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.42))
            start.press(forDuration: slow ? 0.35 : 0.06, thenDragTo: end,
                        withVelocity: slow ? .slow : .fast, thenHoldForDuration: slow ? 0.45 : 0)
        }
        func record(_ name: String) {
            let evidence = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            evidence.name = name
            evidence.lifetime = .keepAlways
            add(evidence)
        }

        record("Before")
        // A tap-on-touch-down implementation must fail this miss.
        drag("Strawberry", to: app.buttons["Blueberry"], x: 0.5, slow: true)
        XCTAssertTrue(empty.exists)
        check("Strawberry", selected: false)

        for name in names {
            for slow in [true, false] {
                drag(name, to: empty, x: slow ? 0.28 : 0.72, slow: slow)
                XCTAssertTrue(filled.waitForExistence(timeout: 3), "\(name) stayed on the shelf")
                check(name, selected: true)
                XCTAssertFalse(app.buttons["Squish the fruit"].exists, "Drop unexpectedly started mashing")
                if slow { record("Dropped \(name)") }
                app.buttons[name].tap()
                XCTAssertTrue(empty.waitForExistence(timeout: 3), "Tap to return \(name) failed")
                check(name, selected: false)
            }
        }

        for (i, name) in ["Strawberry", "Lemon", "Pear"].enumerated() {
            drag(name, to: i == 0 ? empty : filled, x: 0.25 + CGFloat(i) * 0.25, slow: true)
            check(name, selected: true)
            XCTAssertTrue(filled.exists)
        }
        drag("Grape", to: filled, x: 0.5, slow: true)
        check("Grape", selected: false)
        for name in ["Strawberry", "Lemon", "Pear"] {
            check(name, selected: true)
        }
        record("Three fruit in bowl")
        app.terminate()
    }
}
