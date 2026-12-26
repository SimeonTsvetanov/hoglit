package com.hoglit.app.start

import android.os.Build
import android.webkit.WebView
import android.window.SplashScreenView
import androidx.annotation.RequiresApi
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.R

/**
 * The native half of `app/src/android-start.ts`: goes over from what Android shows at the start (values-v31/start.xml) to the page, which
 * begins with the same rolled-up hedgehog. By itself Android would take its own away as soon as the window is there, and that is before
 * the page has drawn anything.
 */
@CapacitorPlugin(name = "Start")
class StartPlugin : Plugin() {
    /** What Android shows, from the moment on when it would have taken it away. */
    private var cover: SplashScreenView? = null

    /** How wide the hedgehog is on the page, in points of the page, as soon as it is drawn there. */
    private var onPage: Float? = null

    override fun load() {
        // Seen beside the page while that has not said its colour yet (BarsPlugin.kt).
        KeptLook.last(context)?.let { activity.window.decorView.setBackgroundColor(context.getColor(it.colour)) }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) holdCover()
    }

    /** The page is drawn, with a hedgehog `ball` wide. */
    @PluginMethod
    fun shown(call: PluginCall) = bridge.executeOnMainThread {
        val ball = call.getFloat("ball") ?: 0f
        bridge.webView.postVisualStateCallback(
            0,
            object : WebView.VisualStateCallback() {
                override fun onComplete(requestId: Long) {
                    onPage = ball
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) uncover()
                }
            },
        )
        call.resolve()
    }

    /** The next start begins in the colour of this look. */
    @PluginMethod
    fun keepLook(call: PluginCall) {
        val look = KeptLook.named(call.getString("look"))
        look.keep(context)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val theme = if (look == KeptLook.DUSK) R.style.Start_Dusk else R.style.Start_Glass
            activity.splashScreen.setSplashScreenTheme(theme)
        }
        call.resolve()
    }

    @RequiresApi(Build.VERSION_CODES.S)
    private fun holdCover() {
        activity.splashScreen.setOnExitAnimationListener { view ->
            cover = view
            if (onPage != null) uncover()
            // A page that never says that it is there has something else to say, and nothing may hide that.
            view.postDelayed(::uncover, PATIENCE_MS)
        }
    }

    /** Fades it over the page. The hedgehog becomes as large as the one below it: each maker of phones shows it in another size. */
    @RequiresApi(Build.VERSION_CODES.S)
    private fun uncover() {
        val view = cover ?: return
        cover = null
        // The page has the same colour. Were this one to fade, there would be a moment with neither of the two hedgehogs: Android draws
        // its own on a surface of its own, which is gone sooner than the rest.
        view.background = null
        val icon = view.iconView
        val wanted = (onPage ?: 0f) * activity.resources.displayMetrics.density
        if (icon != null && icon.width > 0 && wanted > 0) {
            val size = wanted / (icon.width * BALL_PART)
            icon.animate().scaleX(size).scaleY(size).setDuration(FADE_MS)
        }
        view.animate().alpha(0f).setDuration(FADE_MS).withEndAction(view::remove)
    }

    private companion object {
        const val FADE_MS = 160L
        const val PATIENCE_MS = 4000L

        /** How much of the circle that Android shows the hedgehog fills: 170 parts of 192, in scripts/icons/write-start.ts. */
        const val BALL_PART = 0.885f
    }
}
