// keypost <pid> <keycode> <1 down | 0 up>: sends a key event to that process only.
import CoreGraphics
import Foundation
let a = CommandLine.arguments
let e = CGEvent(keyboardEventSource: nil, virtualKey: CGKeyCode(a[2])!, keyDown: a[3] == "1")!
if a[2] == "56" { e.type = .flagsChanged; e.flags = a[3] == "1" ? .maskShift : [] }
e.postToPid(pid_t(a[1])!)
