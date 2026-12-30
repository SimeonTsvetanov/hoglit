package com.hoglit.app.car

import android.webkit.WebView
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.listenToPage
import com.hoglit.app.sound.SoundSession
import org.json.JSONArray
import org.json.JSONObject

/** The native half of `app/src/android-car.ts`, which is the only one that calls it. */
@CapacitorPlugin(name = "Car")
class CarPlugin : Plugin() {
    /** The open call of `follow`: every wish from the car is one more answer to it. */
    private var listener: PluginCall? = null

    override fun load() {
        listenToPage(
            object : WebViewListener() {
                /** The page was loaded anew, and the old one answers no more. */
                override fun onPageStarted(webView: WebView) = leave()
            },
        )
    }

    /** The page is ready to be asked. The call stays open. */
    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun follow(call: PluginCall) = bridge.executeOnMainThread {
        call.setKeepAlive(true)
        listener?.release(bridge)
        listener = call
        CarDesk.ask = { bookId, words -> listener?.resolve(JSObject().put("bookId", bookId).put("words", words)) }
    }

    /** These recordings can be chosen from now on. */
    @PluginMethod
    fun offer(call: PluginCall) {
        val shelves = call.getArray("shelves").mapObjects { shelf ->
            val books = shelf.getJSONArray("books").mapObjects { book ->
                CarBook(book.getString("id"), book.getString("title"), book.getString("author"))
            }
            CarShelf(shelf.getString("title"), books)
        }
        bridge.executeOnMainThread {
            CarDesk.shelves = shelves
            call.resolve()
        }
    }

    /** What was asked for does not play. */
    @PluginMethod
    fun sorry(call: PluginCall) = bridge.executeOnMainThread {
        SoundSession.complain(call.getString("sentence").orEmpty())
        call.resolve()
    }

    /** The page is gone. */
    override fun handleOnDestroy() = leave()

    private fun leave() {
        listener?.release(bridge)
        listener = null
        CarDesk.ask = null
        CarDesk.shelves = null
    }

    private fun <Made> JSONArray.mapObjects(make: (JSONObject) -> Made): List<Made> =
        (0 until length()).map { make(getJSONObject(it)) }
}
