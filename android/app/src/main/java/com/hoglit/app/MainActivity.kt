package com.hoglit.app

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.addCallback
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity
import com.getcapacitor.CapConfig
import com.hoglit.app.bars.BarsPlugin
import com.hoglit.app.files.FilesPlugin
import com.hoglit.app.files.FolderPlugin
import com.hoglit.app.files.SavePlugin
import com.hoglit.app.identity.IdentityPlugin
import com.hoglit.app.keys.KeysPlugin
import com.hoglit.app.sound.MediaPlugin
import com.hoglit.app.start.KeptLook
import com.hoglit.app.start.StartPlugin
import com.hoglit.app.voice.VoicePlugin
import org.json.JSONObject

/**
 * The one window of the app. Capacitor shows the pages in it, from the files that came with the app.
 *
 * Nothing of what the app does is decided here: that is all in the pages, which are the same on the web.
 */
class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Android has ended the app in the background and starts it anew with its old intent: that book has come already.
        if (savedInstanceState != null) intent = Intent(Intent.ACTION_MAIN)
        config = settings()
        // Before the page is there, or it would not know them.
        registerPlugins(
            listOf(
                BarsPlugin::class.java,
                FilesPlugin::class.java,
                FolderPlugin::class.java,
                IdentityPlugin::class.java,
                KeysPlugin::class.java,
                MediaPlugin::class.java,
                SavePlugin::class.java,
                StartPlugin::class.java,
                VoicePlugin::class.java,
            ),
        )
        super.onCreate(savedInstanceState)
        enableEdgeToEdge() // the pages keep clear of the bars of the phone by themselves
        // Or Android lays a veil under its three buttons, in the colour with which the app began and not in that of the page.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) window.isNavigationBarContrastEnforced = false
        letBackLeaveTheScreen()
        askForFastestScreen()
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
     * Asks for the most pictures a second that the screen can show at the size it has now. Some phones and tablets give an app
     * that does not ask 60 and keep 90 or 120 for apps they know, their browser among them: the same pages then move less
     * smoothly here than there. The phone still decides, and gives fewer when it saves its battery.
     */
    private fun askForFastestScreen() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        val screen = display ?: return
        val now = screen.mode
        val fastest = screen.supportedModes
            .filter { it.physicalWidth == now.physicalWidth && it.physicalHeight == now.physicalHeight }
            .maxByOrNull { it.refreshRate } ?: return
        if (fastest.refreshRate <= now.refreshRate) return
        window.attributes = window.attributes.apply { preferredDisplayModeId = fastest.modeId }
    }

    /**
     * The Back of the phone goes the way of the pages, which know what lies over what. On the first screen the app goes to the
     * background and stays as it is, so that a book that is being read aloud goes on.
     */
    private fun letBackLeaveTheScreen() {
        onBackPressedDispatcher.addCallback(this) {
            val pages = bridge?.webView
            if (pages != null && pages.canGoBack()) pages.goBack() else moveTaskToBack(true)
        }
    }
}
