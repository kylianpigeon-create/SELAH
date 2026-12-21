package expo.modules.lockwallpaper

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.Point
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.hardware.display.DisplayManager
import android.net.Uri
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.view.Display
import androidx.annotation.RequiresApi
import org.json.JSONObject
import java.io.File
import java.util.Calendar
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Dessine le verset du jour sur la photo choisie et le pose sur l'écran de verrouillage.
 * JavaScript prépare les versets à l'avance (`entries`) : la nuit, rien ici n'a besoin de React Native ni de SQLite.
 * Tout est gardé hors de la sauvegarde Google, photo comprise.
 */
object LockWallpaper {
  private const val LANDSCAPE = "selah.jpg"
  private const val MARGIN = 32f
  private const val LINE_HEIGHT = 1.4f
  private const val REFERENCE_SIZE = 14f
  private const val REFERENCE_LINE = 20f
  private const val GAP = 8f
  private const val MIN_SIZE = 13f
  private const val MAX_HEIGHT = 0.4f
  private const val CONTRAST = 4.5
  private const val DARK = 0xFF111827.toInt()

  data class Fit(val fontSize: Float, val height: Float, val top: Float, val veil: Float, val lines: List<String>)

  private fun dir(context: Context) = File(context.noBackupFilesDir, "lock-wallpaper").apply { mkdirs() }
  private fun configFile(context: Context) = File(dir(context), "config.json")
  private fun manager(context: Context) = WallpaperManager.getInstance(context)

  fun isSupported(context: Context) =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && manager(context).run { isWallpaperSupported && isSetWallpaperAllowed }

  private fun read(context: Context): JSONObject? = configFile(context).takeIf { it.exists() }?.let { JSONObject(it.readText()) }

  // Écrit à côté puis renomme : une coupure ne laisse jamais un fichier à moitié écrit.
  private fun write(context: Context, config: JSONObject) {
    val next = File(dir(context), "config.tmp")
    next.writeText(config.toString())
    next.renameTo(configFile(context))
  }

  /** Vrai si le téléphone affiche maintenant un autre fond que le dernier posé par SELAH. */
  private fun isReplaced(context: Context, config: JSONObject) =
    config.has("wallpaperId") && manager(context).getWallpaperId(WallpaperManager.FLAG_LOCK) != config.getInt("wallpaperId")

  @Synchronized
  fun status(context: Context): String? = read(context)?.let { it.put("replaced", isReplaced(context, it)).toString() }

  /** Pose un nouveau réglage. Rien n'est gardé si le téléphone refuse le fond. */
  @Synchronized
  fun save(context: Context, json: String) {
    val config = JSONObject(json)
    apply(context, config)
    unused(context, photoFile(config)).forEach { it.delete() }
  }

  /** Remplace les versets à venir, puis met le fond à jour si celui du jour a changé. */
  @Synchronized
  fun updateEntries(context: Context, entries: String) {
    val config = read(context) ?: return
    config.put("entries", org.json.JSONArray(entries))
    write(context, config)
    refresh(context)
  }

  @Synchronized
  fun refresh(context: Context) {
    val config = read(context) ?: return
    if (isReplaced(context, config)) return
    if (config.optString("applied") == entry(config).toString()) schedule(context) else apply(context, config)
  }

  @Synchronized
  fun stop(context: Context) {
    alarms(context).cancel(alarm(context))
    dir(context).deleteRecursively()
  }

  private fun apply(context: Context, config: JSONObject) {
    val entry = entry(config)
    val bitmap = draw(context, config, entry.getString("text"), entry.getString("reference"))
    try {
      val id = manager(context).setBitmap(bitmap, null, false, WallpaperManager.FLAG_LOCK)
      check(id != 0) { "Le téléphone a refusé le fond d'écran" }
      write(context, config.put("wallpaperId", id).put("applied", entry.toString()))
    } finally {
      bitmap.recycle()
    }
    schedule(context)
  }

  /** Verset du jour. Après le dernier préparé, la liste reprend au début. */
  private fun entry(config: JSONObject): JSONObject {
    val entries = config.getJSONArray("entries")
    val today = Calendar.getInstance()
    val date = "%04d-%02d-%02d".format(java.util.Locale.ROOT, today[Calendar.YEAR], today[Calendar.MONTH] + 1, today[Calendar.DAY_OF_MONTH])
    for (i in 0 until entries.length()) if (entries.getJSONObject(i).getString("date") == date) return entries.getJSONObject(i)
    val first = entries.getJSONObject(0).getString("date").split("-").map { it.toInt() }
    val start = Calendar.getInstance().apply { clear(); set(first[0], first[1] - 1, first[2], 12, 0) }
    val noon = Calendar.getInstance().apply { val (y, m, d) = date.split("-").map { it.toInt() }; clear(); set(y, m - 1, d, 12, 0) }
    val days = Math.round((noon.timeInMillis - start.timeInMillis) / 86_400_000.0).toInt()
    return entries.getJSONObject(if (days < 0) 0 else days % entries.length())
  }

  // --- Réveil de la nuit ---

  private fun alarms(context: Context) = context.getSystemService(AlarmManager::class.java)

  private fun alarm(context: Context) = PendingIntent.getBroadcast(
    context, 0, Intent(context, LockWallpaperReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  /** Heure approximative, donc sans autorisation : Android peut décaler un peu pour économiser la batterie. */
  private fun schedule(context: Context) {
    val next = Calendar.getInstance().apply {
      add(Calendar.DAY_OF_MONTH, 1)
      set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 2); set(Calendar.SECOND, 0)
    }
    alarms(context).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.timeInMillis, alarm(context))
  }

  // --- Photo ---

  private fun density(context: Context) = context.resources.displayMetrics.density

  private fun screen(context: Context): Point {
    val display = context.getSystemService(DisplayManager::class.java).getDisplay(Display.DEFAULT_DISPLAY)
    // L'app reste en portrait : la hauteur est toujours le grand côté.
    return Point().also { @Suppress("DEPRECATION") display.getRealSize(it) }.let { Point(min(it.x, it.y), max(it.x, it.y)) }
  }

  private fun photoFile(config: JSONObject) = File(Uri.parse(config.getString("photo")).path!!)

  private fun unused(context: Context, vararg used: File?) =
    dir(context).listFiles()?.filter { it.extension == "jpg" && it.name != LANDSCAPE && it !in used }.orEmpty()

  /** Recadre l'image aux dimensions de l'écran et renvoie l'adresse de la copie. Le paysage de SELAH n'est préparé qu'une fois. */
  @RequiresApi(Build.VERSION_CODES.P)
  fun prepare(context: Context, address: String, landscape: Boolean): String {
    val file = File(dir(context), if (landscape) LANDSCAPE else "photo-${System.currentTimeMillis()}.jpg")
    if (landscape && file.exists()) return Uri.fromFile(file).toString()
    val size = screen(context)
    val uri = Uri.parse(address)
    val resource = if (uri.scheme == null || address.startsWith("file:///android_res/")) {
      context.resources.getIdentifier(address.substringAfterLast('/').substringBeforeLast('.'), "drawable", context.packageName)
    } else 0
    val source = when {
      resource != 0 -> ImageDecoder.createSource(context.resources, resource)
      uri.scheme == "file" -> ImageDecoder.createSource(File(uri.path!!))
      else -> ImageDecoder.createSource(context.contentResolver, uri)
    }
    val image = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
      decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
      val scale = max(size.x / info.size.width.toFloat(), size.y / info.size.height.toFloat())
      if (scale < 1) decoder.setTargetSize(ceil(info.size.width * scale).toInt(), ceil(info.size.height * scale).toInt())
    }
    val scale = max(size.x / image.width.toFloat(), size.y / image.height.toFloat())
    val w = image.width * scale
    val h = image.height * scale
    val result = Bitmap.createBitmap(size.x, size.y, Bitmap.Config.ARGB_8888)
    val left = (size.x - w) / 2
    val top = (size.y - h) / 2
    Canvas(result).apply { drawColor(Color.WHITE); drawBitmap(image, null, RectF(left, top, left + w, top + h), Paint(Paint.FILTER_BITMAP_FLAG)) }
    file.outputStream().use { result.compress(Bitmap.CompressFormat.JPEG, 92, it) }
    image.recycle()
    result.recycle()
    // Une photo essayée puis abandonnée ne reste pas sur le téléphone.
    if (!landscape) unused(context, file, read(context)?.let { photoFile(it) }).forEach { it.delete() }
    return Uri.fromFile(file).toString()
  }

  // --- Texte ---

  private fun paint(context: Context, font: String, size: Float, color: Int) = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
    typeface = Typeface.createFromAsset(context.assets, "fonts/$font.ttf")
    textSize = size
    this.color = color
  }

  private fun lines(text: String, paint: TextPaint, width: Int): StaticLayout =
    StaticLayout.Builder.obtain(text, 0, text.length, paint, width)
      .setIncludePad(false)
      .setBreakStrategy(Layout.BREAK_STRATEGY_HIGH_QUALITY)
      .setHyphenationFrequency(Layout.HYPHENATION_FREQUENCY_NONE)
      .build()

  private fun baseSize(look: JSONObject) = when (look.getString("size")) { "small" -> 18f; "large" -> 27f; else -> 22f }

  /**
   * Taille, place et voile du verset, en dp. Un verset long rétrécit, puis remonte s'il dépasse `bottom`,
   * la limite basse retenue au moment du placement.
   */
  fun fit(context: Context, look: JSONObject, text: String): Fit {
    val d = density(context)
    val size = screen(context)
    val width = (size.x - 2 * MARGIN * d).toInt()
    var font = baseSize(look)
    var height: Float
    var layout: StaticLayout
    while (true) {
      layout = lines(text, paint(context, "Lora_400Regular", font * d, Color.WHITE), width)
      height = layout.lineCount * font * LINE_HEIGHT + GAP + REFERENCE_LINE
      if (height <= MAX_HEIGHT * size.y / d || font <= MIN_SIZE) break
      font -= 0.5f
    }
    val top = min(look.getDouble("top").toFloat(), look.getDouble("bottom").toFloat() - height)
    val rows = List(layout.lineCount) { text.substring(layout.getLineStart(it), layout.getLineEnd(it)).trim() }
    return Fit(font, height, top, veil(look, top * d, height * d, size, MARGIN * d), rows)
  }

  private var sample: Pair<String, Bitmap>? = null

  private fun small(path: String): Bitmap {
    sample?.let { if (it.first == path) return it.second }
    val bitmap = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = 16 }) ?: error("Photo illisible")
    sample = path to bitmap
    return bitmap
  }

  private fun luminance(color: Int): Double {
    fun channel(v: Int) = (v / 255.0).let { if (it <= 0.04045) it / 12.92 else ((it + 0.055) / 1.055).pow(2.4) }
    return 0.2126 * channel(Color.red(color)) + 0.7152 * channel(Color.green(color)) + 0.0722 * channel(Color.blue(color))
  }

  private fun mix(under: Int, over: Int, alpha: Float): Int {
    fun channel(a: Int, b: Int) = (a + (b - a) * alpha).toInt()
    return Color.rgb(channel(Color.red(under), Color.red(over)), channel(Color.green(under), Color.green(over)), channel(Color.blue(under), Color.blue(over)))
  }

  private fun isLight(look: JSONObject) = look.getString("tone") != "dark"

  /** Le voile le plus léger qui laisse le verset lisible sur la partie la plus gênante de la photo. */
  private fun veil(look: JSONObject, top: Float, height: Float, screen: Point, margin: Float): Float {
    val image = small(photoFile(look).path)
    val k = image.width / screen.x.toFloat()
    val area = Rect((margin * k).toInt(), (top * k).toInt().coerceIn(0, image.height - 1), ((screen.x - margin) * k).toInt(), ((top + height) * k).toInt().coerceIn(1, image.height))
    val pixels = ArrayList<Int>()
    for (y in area.top until max(area.bottom, area.top + 1)) for (x in area.left until area.right) pixels.add(image.getPixel(x, y))
    pixels.sortBy { luminance(it) }
    val light = isLight(look)
    val worst = pixels[((pixels.size - 1) * if (light) 0.98 else 0.02).toInt()]
    val ink = luminance(if (light) Color.WHITE else DARK)
    var alpha = 0f
    while (alpha < 0.9f) {
      val under = luminance(mix(worst, if (light) DARK else Color.WHITE, alpha))
      if ((max(ink, under) + 0.05) / (min(ink, under) + 0.05) >= CONTRAST) break
      alpha += 0.05f
    }
    return alpha
  }

  private fun draw(context: Context, look: JSONObject, text: String, reference: String): Bitmap {
    val d = density(context)
    val size = screen(context)
    val fit = fit(context, look, text)
    val light = isLight(look)
    val ink = if (light) Color.WHITE else DARK
    val result = Bitmap.createBitmap(size.x, size.y, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(result)
    val photo = BitmapFactory.decodeFile(photoFile(look).path) ?: error("Photo illisible")
    canvas.drawBitmap(photo, null, Rect(0, 0, size.x, size.y), Paint(Paint.FILTER_BITMAP_FLAG))
    photo.recycle()
    canvas.drawColor(if (light) DARK else Color.WHITE, fit.veil)

    val align = look.getString("align")
    val left = MARGIN * d
    val width = size.x - 2 * left
    fun line(content: String, paint: TextPaint, top: Float, height: Float) {
      val free = width - paint.measureText(content)
      val x = left + when (align) { "center" -> free / 2; "right" -> free; else -> 0f }
      val metrics = paint.fontMetrics
      canvas.drawText(content, x, top + (height - (metrics.descent - metrics.ascent)) / 2 - metrics.ascent, paint)
    }
    val verse = paint(context, "Lora_400Regular", fit.fontSize * d, ink)
    val step = fit.fontSize * LINE_HEIGHT * d
    fit.lines.forEachIndexed { i, row -> line(row, verse, fit.top * d + i * step, step) }
    line(reference, paint(context, "Inter_500Medium", REFERENCE_SIZE * d, ink), fit.top * d + fit.lines.size * step + GAP * d, REFERENCE_LINE * d)
    return result
  }

  private fun Canvas.drawColor(color: Int, alpha: Float) = drawColor(Color.argb((alpha * 255).toInt(), Color.red(color), Color.green(color), Color.blue(color)))
}
