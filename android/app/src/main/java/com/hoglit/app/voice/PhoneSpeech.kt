package com.hoglit.app.voice

import android.content.Context
import android.media.AudioAttributes
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import java.util.Locale

/**
 * The speech of the phone, which another app gives and which takes a moment to answer. It is started when it is asked for the
 * first time. Every function is called on the main thread; what [tell] gets comes from any.
 */
class PhoneSpeech(private val context: Context, private val tell: (what: String, id: String) -> Unit) {
    private var speech: TextToSpeech? = null
    private var isReady = false
    private val waiting = mutableListOf<(TextToSpeech?) -> Unit>()

    /** The name of the app that speaks. Missing while none does. */
    val app: String? get() = if (isReady) speech?.defaultEngine else null

    /** Hands over the speech once it answers, or nothing when the phone has none. The next one who asks tries again. */
    fun whenReady(act: (TextToSpeech?) -> Unit) {
        if (isReady) {
            act(speech)
            return
        }
        waiting.add(act)
        if (speech == null) {
            // Posted, because a phone without any speech answers before the line is through.
            speech = TextToSpeech(context) { status ->
                Handler(Looper.getMainLooper()).post { answered(status == TextToSpeech.SUCCESS) }
            }
        }
    }

    fun hush() {
        if (isReady) speech?.stop()
    }

    fun shutDown() {
        speech?.shutdown()
        speech = null
        isReady = false
    }

    private fun answered(hasSpeech: Boolean) {
        isReady = hasSpeech && speech != null
        if (isReady) speech?.prepare() else shutDown()
        val asked = waiting.toList()
        waiting.clear()
        asked.forEach { it(speech) }
    }

    private fun TextToSpeech.prepare() {
        setAudioAttributes(SPEECH_SOUND)
        setOnUtteranceProgressListener(
            object : UtteranceProgressListener() {
                override fun onStart(id: String) = tell("began", id)

                override fun onDone(id: String) = tell("ended", id)

                @Deprecated("Android calls the one with the code, but wants this one too")
                override fun onError(id: String) = tell("failed", id)

                override fun onError(id: String, code: Int) = tell("failed", id)
            },
        )
    }

    companion object {
        /** So that the phone handles it as a book and not as a sound of the screen. */
        val SPEECH_SOUND: AudioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
    }
}

/** Returns the voices that are on the phone and speak without a server. */
fun localVoices(speech: TextToSpeech): List<Voice> {
    // Null, and even an error inside, comes from speech apps that name no voices at all.
    val all = runCatching { speech.voices }.getOrNull().orEmpty()
    return all
        .filter { !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }
        .sortedBy { it.name }
}

/** Writes a language as the web does, "en-GB". Some speech apps name it by three letters, "eng-GBR". */
fun tagOf(locale: Locale): String {
    val language = Locale.getISOLanguages().find { Locale.forLanguageTag(it).isO3Language == locale.language } ?: locale.language
    val country = Locale.getISOCountries().find { Locale.forLanguageTag("und-$it").isO3Country == locale.country } ?: locale.country
    return if (country.isEmpty()) language else "$language-$country"
}
