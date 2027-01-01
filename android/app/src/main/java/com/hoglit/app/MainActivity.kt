package com.hoglit.app

import android.app.SearchManager
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.KeyEvent
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity
import com.getcapacitor.CapConfig
import com.hoglit.app.bars.BarsPlugin
import com.hoglit.app.bars.FullScreen
import com.hoglit.app.car.CarDesk
import com.hoglit.app.car.CarPlugin
import com.hoglit.app.copy.CopyPlugin
import com.hoglit.app.files.FilesPlugin
import com.hoglit.app.files.FolderPlugin
import com.hoglit.app.files.SavePlugin
import com.hoglit.app.identity.IdentityPlugin
import com.hoglit.app.keys.KeysPlugin
import com.hoglit.app.net.BringPlugin
import com.hoglit.app.reminder.ReminderPlugin
import com.hoglit.app.screen.ScreenRate
import com.hoglit.app.sound.MediaPlugin
import com.hoglit.app.start.KeptLook
import com.hoglit.app.start.ReturnPlugin
import com.hoglit.app.start.StartPlugin
import com.hoglit.app.voice.VoicePlugin
import com.hoglit.app.widget.WidgetPlugin
import org.json.JSONObject

/**
 * The one window of the app. Capacitor shows the pages in it, from the files that came with the app.
 *
 * Nothing of what the app does is decided here: that is all in the pages, which are the same on the web.
 */
class MainActivity : BridgeActivity() {
    private val rate by lazy { ScreenRate(this) }
    val fullScreen by lazy { FullScreen(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        // Android has ended the app in the background and starts it anew with its old intent: that book has come already.
        if (savedInstanceState != null) intent = Intent(Intent.ACTION_MAIN)
        config = settings()
        // Before the page is there, or it would not know them.
        registerPlugins(
            listOf(
                BarsPlugin::class.java,
                BringPlugin::class.java,
                CarPlugin::class.java,
                CopyPlugin::class.java,
                FilesPlugin::class.java,
                FolderPlugin::class.java,
                IdentityPlugin::class.java,
                KeysPlugin::class.java,
                MediaPlugin::class.java,
                ReminderPlugin::class.java,
                ReturnPlugin::class.java,
                SavePlugin::class.java,
                StartPlugin::class.java,
                VoicePlugin::class.java,
                WidgetPlugin::class.java,
            ),
        )
        super.onCreate(savedInstanceState)
        enableEdgeToEdge() // the pages keep clear of the bars of the phone by themselves
        // Or Android lays a veil under its three buttons, in the colour with which the app began and not in that of the page.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) window.isNavigationBarContrastEnforced = false
        volumeControlStream = AudioManager.STREAM_MUSIC // that of the book, and never the ringing, also while the voice has a pause
        fullScreen.begin()
        letBackLeaveTheScreen()
        hearWish(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        hearWish(intent)
    }

    /** "Play The Sea with this app", said to the phone. */
    private fun hearWish(intent: Intent) {
        if (intent.action != MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH) return
        CarDesk.hear(intent.getStringExtra(SearchManager.QUERY).orEmpty())
    }

    override fun onStart() {
        super.onStart()
        isInFront = true
        rate.begin(bridge?.webView)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) fullScreen.hide()
    }

    override fun onStop() {
        isInFront = false
        rate.end()
        super.onStop()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val keys = bridge?.getPlugin("Keys")?.instance as? KeysPlugin
        return keys?.take(event) == true || super.dispatchKeyEvent(event)
    }

    /**
     * What Capacitor would else read from a file that its own tool writes. We do without that tool: docs/DECISIONS.md, T-22.
     *
     * The address of the pages, `https://localhost`, is Capacitor's own. Never change it: everything that the reader keeps
     * belongs to that address and would be gone.
     */
    private fun settings(): CapConfig =
        CapConfig.Builder(this)
            .setLoggingEnabled(BuildConfig.DEBUG)
            .setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
            .setPluginsConfiguration(JSONObject().put("SystemBars", bars()))
            .create()

    /** What is known of the bars of the phone before there is a page: that it reaches under them, and which signs can be read there. */
    private fun bars() =
        JSONObject()
            .put("initialViewportFitValueHint", "cover")
            .put("style", KeptLook.last(this)?.behindSigns ?: "DEFAULT")

    /**
     * The Back of the phone goes the way of the pages, which know what lies over what. On the first screen the app goes to the
     * background and stays as it is, so that a book that is being read aloud goes on.
     */
    private fun letBackLeaveTheScreen() {
        onBackPressedDispatcher.addCallback(this) {
            val pages = bridge?.webView
            if (pages != null && pages.canGoBack()) pages.goBack() else moveTaskToBack(true)
            fullScreen.hide() // the gesture, or the swipe to the Back button, has brought the bars
        }
    }

    companion object {
        /** Whether the reader has the app before them. Nobody has to be reminded of it then. */
        var isInFront = false
            private set
    }
}
