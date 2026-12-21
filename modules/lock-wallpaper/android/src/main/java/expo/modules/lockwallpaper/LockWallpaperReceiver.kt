package expo.modules.lockwallpaper

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import kotlin.concurrent.thread

/** Réveil de la nuit, redémarrage, mise à jour de l'app ou changement d'heure : le verset du jour est peut-être un autre. */
class LockWallpaperReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    thread {
      try {
        LockWallpaper.refresh(context.applicationContext)
      } catch (e: Exception) {
        Log.w("LockWallpaper", "Fond non mis à jour", e)
      } finally {
        pending.finish()
      }
    }
  }
}
