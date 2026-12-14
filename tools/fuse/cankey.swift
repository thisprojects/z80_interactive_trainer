// Prints "true" if macOS lets this terminal send key events (System Settings > Privacy & Security > Accessibility).
import CoreGraphics
print(CGPreflightPostEventAccess())
