package com.hoglit.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.AtomicFile
import com.hoglit.app.BuildConfig
import java.io.File
import java.io.IOException
import java.time.LocalDate
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** What the widget shows on one day. */
class WidgetDay(
    val name: String,
    val level: String,
    val goOn: String,
    /** "18 of 30 min", for a small widget. */
    val amount: String,
    /** The same with the word "today". */
    val today: String,
    /** How much of the goal is read, from 0 to 100. */
    val percent: Int,
    val picture: Bitmap?,
)

/** What the page has written for the widget (`WidgetView` in `app/src/shell/layers/feature.ts`), in a folder of the app. */
class WidgetNote(context: Context) {
    private val folder = File(context.filesDir, "widget")
    private val note = AtomicFile(File(folder, "view.json"))

    /** None after a new version of the app: its hedgehog may be drawn otherwise. */
    fun knownPictures(): List<String> {
        val kept = read() ?: return emptyList()
        if (kept.optInt(BY) != BuildConfig.VERSION_CODE) return emptyList()
        return picturesOf(kept).filter { fileOf(it).exists() }
    }

    /** Keeps what the page tells, and forgets the pictures that nobody needs any more. */
    @Throws(IOException::class)
    fun keep(view: String, pictures: Map<String, ByteArray>) {
        folder.mkdirs()
        pictures.forEach { (name, bytes) -> write(AtomicFile(fileOf(name)), bytes) }
        val told = JSONObject(view).put(BY, BuildConfig.VERSION_CODE)
        write(note, told.toString().toByteArray())
        val needed = picturesOf(told).map(::fileOf).toSet()
        folder.listFiles { file -> file.extension == "png" && file !in needed }?.forEach(File::delete)
    }

    /** What there is to show on this day. Null: the app was never open yet. */
    fun of(day: LocalDate): WidgetDay? {
        val told = read() ?: return null
        val days = daysOf(told)
        // The days are written so that their order is that of the letters. A clock that was set back still has the first one.
        val now = days.lastOrNull { it.getString("from") <= day.toString() } ?: days.firstOrNull() ?: return null
        return WidgetDay(
            name = told.getString("name"),
            level = told.getString("level"),
            goOn = told.getString("goOn"),
            amount = now.getString("amount"),
            today = now.getString("today"),
            percent = (now.getDouble("share") * 100).toInt(),
            picture = BitmapFactory.decodeFile(fileOf(now.getString("picture")).path),
        )
    }

    private fun read(): JSONObject? =
        try {
            JSONObject(note.readFully().decodeToString())
        } catch (_: IOException) {
            null // nobody has told anything yet
        } catch (_: JSONException) {
            null
        }

    private fun write(file: AtomicFile, bytes: ByteArray) {
        val stream = file.startWrite()
        try {
            stream.write(bytes)
            file.finishWrite(stream)
        } catch (full: IOException) {
            file.failWrite(stream)
            throw full
        }
    }

    private fun daysOf(told: JSONObject): List<JSONObject> {
        val days = told.optJSONArray("days") ?: JSONArray()
        return List(days.length(), days::getJSONObject)
    }

    private fun picturesOf(told: JSONObject) = daysOf(told).map { it.getString("picture") }.distinct()

    private fun fileOf(picture: String) = File(folder, "$picture.png")

    private companion object {
        /** Under this name stands which version of the app has written the note. */
        const val BY = "by"
    }
}
