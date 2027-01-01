package com.hoglit.app.reminder

import android.content.Context
import android.util.AtomicFile
import java.io.File
import java.io.IOException
import java.time.LocalDateTime
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** One reminder, as the page has written it (`Reminder` in `packages/platform/src/reminder/port.ts`). */
class Reminder(val at: LocalDateTime, val title: String, val text: String)

/** The reminders that are planned, in a file of the app: nobody can ask the page while it is closed. */
class ReminderPlan(context: Context) {
    private val note = AtomicFile(File(context.filesDir, "reminders.json"))

    @Throws(IOException::class)
    fun keep(reminders: JSONArray) {
        val stream = note.startWrite()
        try {
            stream.write(reminders.toString().toByteArray())
            note.finishWrite(stream)
        } catch (full: IOException) {
            note.failWrite(stream)
            throw full
        }
    }

    /** The first one that is still to come. */
    fun nextAfter(now: LocalDateTime): Reminder? = read().firstOrNull { it.at > now }

    /** The one of today whose moment has come. One of another day, which the phone has slept through, comes no more. */
    fun dueAt(now: LocalDateTime): Reminder? =
        read().lastOrNull { it.at <= now && it.at.toLocalDate() == now.toLocalDate() }

    private fun read(): List<Reminder> =
        try {
            val kept = JSONArray(note.readFully().decodeToString())
            List(kept.length()) { toReminder(kept.getJSONObject(it)) }
        } catch (_: IOException) {
            emptyList() // nothing was planned yet
        } catch (_: JSONException) {
            emptyList()
        }

    private fun toReminder(one: JSONObject) =
        Reminder(LocalDateTime.parse(one.getString("at")), one.getString("title"), one.getString("text"))
}
