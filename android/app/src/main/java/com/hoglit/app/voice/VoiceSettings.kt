package com.hoglit.app.voice

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.util.Log

/** The page of the phone for reading aloud. Android has no public name for it, but every phone has had it since Android 1.6. */
private const val SPEECH_SETTINGS = "com.android.settings.TTS_SETTINGS"

/**
 * Opens the list in which a voice is downloaded, as near to it as the phone lets us.
 *
 * @param speechApp the app that speaks. It has a list of its own, with every language.
 * @return whether anything has opened.
 */
fun openVoiceSettings(activity: Activity, speechApp: String?): Boolean {
    val listOfApp = speechApp?.let { Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).setPackage(it) }
    val ways = listOfNotNull(listOfApp, Intent(SPEECH_SETTINGS), Intent(Settings.ACTION_SETTINGS))
    return ways.any { canOpen(activity, it) }
}

private fun canOpen(activity: Activity, way: Intent): Boolean = try {
    activity.startActivity(way)
    true
} catch (cause: ActivityNotFoundException) {
    Log.i("Hoglit", "The phone does not know ${way.action}", cause)
    false
} catch (cause: SecurityException) { // the page is there, and only the phone itself may open it
    Log.i("Hoglit", "The phone keeps ${way.action} to itself", cause)
    false
}
