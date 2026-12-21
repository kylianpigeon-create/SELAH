package expo.modules.lockwallpaper

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

private const val PICK_PHOTO = 7301

@RequiresApi(Build.VERSION_CODES.P)
class LockWallpaperModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var picking: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("LockWallpaper")

    Function("isSupported") { LockWallpaper.isSupported(context) }
    Function("status") { LockWallpaper.status(context) }
    Function("fit") { look: String, text: String ->
      LockWallpaper.fit(context, JSONObject(look), text).let { mapOf("fontSize" to it.fontSize, "height" to it.height, "top" to it.top, "veil" to it.veil, "lines" to it.lines) }
    }

    AsyncFunction("prepare") { address: String, landscape: Boolean -> LockWallpaper.prepare(context, address, landscape) }
    AsyncFunction("save") { config: String -> LockWallpaper.save(context, config) }
    AsyncFunction("updateEntries") { entries: String -> LockWallpaper.updateEntries(context, entries) }
    AsyncFunction("stop") { LockWallpaper.stop(context) }

    // Le sélecteur du système ne donne accès qu'à la photo choisie : aucune autorisation à demander.
    AsyncFunction("pickPhoto") { promise: Promise ->
      picking?.resolve(null)
      picking = promise
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) Intent(MediaStore.ACTION_PICK_IMAGES) else Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
      try {
        appContext.throwingActivity.startActivityForResult(intent.setType("image/*"), PICK_PHOTO)
      } catch (e: Exception) {
        picking = null
        throw e
      }
    }
    OnActivityResult { _, result ->
      if (result.requestCode == PICK_PHOTO) {
        picking?.resolve(if (result.resultCode == Activity.RESULT_OK) result.data?.data?.toString() else null)
        picking = null
      }
    }
  }
}
