package expo.modules.appicon

import android.app.Activity
import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Android retient lui-même l'alias actif : c'est la seule source de vérité, rien n'est écrit dans user.db.
 * Il ferme aussi l'app quand on désactive l'alias qui l'a ouverte. Le choix attend donc que l'app ne soit plus à l'écran.
 */
class AppIconModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun alias(name: String) = ComponentName(context.packageName, "${context.packageName}.$name")

  private fun setEnabled(name: String, enabled: Boolean) = context.packageManager.setComponentEnabledSetting(
    alias(name),
    if (enabled) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
    PackageManager.DONT_KILL_APP
  )

  private fun current() =
    if (context.packageManager.getComponentEnabledSetting(alias("IconWhite")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) "white" else "color"

  // La nouvelle icône d'abord : l'app garde toujours une entrée dans le lanceur.
  private fun apply(icon: String) {
    val white = icon == "white"
    setEnabled(if (white) "IconWhite" else "IconColor", true)
    setEnabled(if (white) "IconColor" else "IconWhite", false)
  }

  @Volatile private var pending: String? = null

  // onStop et non onPause : une demande d'autorisation met l'app en pause sans la quitter.
  private val onLeave = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityStopped(activity: Activity) {
      val icon = pending ?: return
      if (activity.isChangingConfigurations) return
      pending = null
      if (icon != current()) apply(icon)
    }
    override fun onActivityCreated(activity: Activity, state: Bundle?) = Unit
    override fun onActivityStarted(activity: Activity) = Unit
    override fun onActivityResumed(activity: Activity) = Unit
    override fun onActivityPaused(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit
    override fun onActivityDestroyed(activity: Activity) = Unit
  }

  private val application get() = context.applicationContext as Application

  override fun definition() = ModuleDefinition {
    Name("AppIcon")

    OnCreate { application.registerActivityLifecycleCallbacks(onLeave) }
    OnDestroy { (appContext.reactContext?.applicationContext as? Application)?.unregisterActivityLifecycleCallbacks(onLeave) }

    Function("get") { pending ?: current() }
    Function("set") { icon: String -> pending = icon }
  }
}
