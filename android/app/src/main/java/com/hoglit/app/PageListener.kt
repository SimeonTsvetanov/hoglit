package com.hoglit.app

import com.getcapacitor.Plugin
import com.getcapacitor.WebViewListener

/**
 * Lets a plugin hear what becomes of the page. Called from its `load`.
 *
 * Not at once: Capacitor loads the plugins first and then takes a new list of listeners, so whoever joined before hears nothing.
 */
fun Plugin.listenToPage(listener: WebViewListener) {
    bridge.webView.post { bridge.addWebViewListener(listener) }
}
