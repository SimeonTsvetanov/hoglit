package com.hoglit.app.voice

import android.speech.tts.TextToSpeech
import android.speech.tts.Voice
import android.util.Log
import android.webkit.WebView
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * The native half of `packages/platform/src/voice/android.ts`, which is the only one that calls it. It knows nothing of books: it
 * says one piece of text after the other, and tells when each begins and ends.
 */
@CapacitorPlugin(name = "Voice")
class VoicePlugin : Plugin() {
    /** The open call of `begin`: all that is told is one more answer to it. */
    private var listener: PluginCall? = null
    private lateinit var speech: PhoneSpeech
    private lateinit var focus: SoundFocus

    /** The voices by their names, as they were asked for last. */
    private var known: Map<String, Voice> = emptyMap()

    override fun load() {
        speech = PhoneSpeech(context) { what, id -> onMainThread { tell(what, id) } }
        focus = SoundFocus(context) {
            speech.hush()
            listener?.resolve(JSObject().put("what", "interrupted"))
        }
        bridge.addWebViewListener(
            object : WebViewListener() {
                /** The page was loaded anew, and nobody hears what the voice of the old one tells. */
                override fun onPageStarted(webView: WebView) = stop()
            },
        )
    }

    /** Names the voices that need no server: any other would send the book to one. */
    @PluginMethod
    fun voices(call: PluginCall) = onMainThread {
        speech.whenReady { ready ->
            known = ready?.let(::localVoices).orEmpty().associateBy { it.name }
            val named = known.values.map { voice ->
                JSObject().put("id", voice.name).put("name", voice.name).put("language", tagOf(voice.locale))
            }
            call.resolve(JSObject().put("voices", JSArray(named)))
        }
    }

    /** Leads to the voices that can be added. What is there afterwards is asked anew, also when another app speaks by then. */
    @PluginMethod
    fun openSettings(call: PluginCall) = onMainThread {
        val hasOpened = openVoiceSettings(activity, speech.app)
        speech.shutDown()
        if (hasOpened) call.resolve() else call.reject("The phone has no settings for its voices.")
    }

    /** Somebody wants to speak. The call stays open until `end`. */
    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun begin(call: PluginCall) = onMainThread {
        call.setKeepAlive(true)
        listener?.release(bridge)
        listener = call
    }

    /** Says a piece behind those that wait. */
    @PluginMethod
    fun say(call: PluginCall) = onMainThread {
        speech.whenReady { ready -> say(call, ready) }
    }

    private fun say(call: PluginCall, ready: TextToSpeech?) {
        val id = call.getString("id")
        val text = call.getString("text")
        val voice = known[call.getString("voice")]
        if (ready == null || id == null || text == null || voice == null) {
            call.reject("The phone has no voice for this.")
            return
        }
        if (!focus.take()) { // a call is going on
            listener?.resolve(JSObject().put("what", "interrupted"))
            call.resolve()
            return
        }
        ready.voice = voice
        ready.setSpeechRate(call.getDouble("speed")?.toFloat() ?: 1f)
        if (ready.speak(text, TextToSpeech.QUEUE_ADD, null, id) == TextToSpeech.SUCCESS) {
            call.resolve()
        } else {
            Log.w("Hoglit", "The voice of the phone took no text, so it is started anew the next time")
            speech.shutDown()
            call.reject("The voice of the phone took no text.")
        }
    }

    @PluginMethod
    fun hush(call: PluginCall) = onMainThread {
        speech.hush()
        call.resolve()
    }

    @PluginMethod
    fun end(call: PluginCall) = onMainThread {
        stop()
        call.resolve()
    }

    override fun handleOnDestroy() {
        stop()
        speech.shutDown()
    }

    private fun stop() {
        speech.hush()
        focus.giveBack()
        listener?.release(bridge)
        listener = null
    }

    private fun tell(what: String, id: String) {
        listener?.resolve(JSObject().put("what", what).put("id", id))
    }

    private fun onMainThread(act: () -> Unit) = bridge.executeOnMainThread(act)
}
