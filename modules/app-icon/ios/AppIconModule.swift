import ExpoModulesCore
import UIKit

private let white = "AppIconWhite"

/// iOS retient lui-même l'icône choisie : rien n'est écrit dans user.db.
/// UIKit ne se lit que sur le fil principal, alors que `get` répond tout de suite : `current` garde la dernière valeur lue.
public class AppIconModule: Module {
  private var current = "color"

  private func refresh() {
    DispatchQueue.main.async { self.current = UIApplication.shared.alternateIconName == white ? "white" : "color" }
  }

  public func definition() -> ModuleDefinition {
    Name("AppIcon")

    OnCreate { self.refresh() }
    OnAppBecomesActive { self.refresh() }

    Function("get") { self.current }

    Function("set") { (icon: String) in
      self.current = icon
      DispatchQueue.main.async {
        UIApplication.shared.setAlternateIconName(icon == "white" ? white : nil) { error in
          if error != nil { self.refresh() }
        }
      }
    }
  }
}
