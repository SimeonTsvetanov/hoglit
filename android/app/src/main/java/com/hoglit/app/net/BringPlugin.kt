package com.hoglit.app.net

import com.getcapacitor.Bridge
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.hoglit.app.BuildConfig
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicReference

/**
 * The native half of `packages/platform/src/net/android.ts`: brings a book from a library, also from one that lets no page read its
 * files. Only from the libraries that `isLibrary` knows, one at a time, and only because the reader has asked for that book.
 */
@CapacitorPlugin(name = "Bring")
class BringPlugin : Plugin() {
    private val folder get() = File(context.cacheDir, "brought")

    /** The call that is being answered. Another one, or `stop`, takes its place, and it ends at its next piece. */
    private val current = AtomicReference<PluginCall?>()

    /** What an app that was ended in the middle has left. */
    override fun load() {
        execute { folder.deleteRecursively() }
    }

    /** Answers with `loaded` and `whole` while it comes, then once with its `address`, or with a `failure`. */
    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun bring(call: PluginCall) {
        call.setKeepAlive(true)
        current.set(call)
        Thread {
            val answer = try {
                fetch(call)
            } catch (_: IOException) {
                JSObject().put("failure", NOT_REACHED)
            }
            call.resolve(answer)
            call.release(bridge)
        }.start()
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        current.set(null)
        call.resolve()
    }

    /** The page has the file, so this copy may go. */
    @PluginMethod
    fun forget(call: PluginCall) = execute {
        folder.deleteRecursively()
        call.resolve()
    }

    private fun fetch(call: PluginCall): JSObject {
        val address = URL(call.getString("address").orEmpty())
        if (!isLibrary(address)) return JSObject().put("failure", REFUSED)
        val connection = address.openConnection() as HttpURLConnection
        connection.connectTimeout = MOST_SILENCE_MS
        connection.readTimeout = MOST_SILENCE_MS
        // The library asks every app to say what it is and where its makers can be found: www.gutenberg.org/policy/terms_of_use.html.
        connection.setRequestProperty("User-Agent", "Hoglit/${BuildConfig.VERSION_NAME} (+https://hoglit.com)")
        try {
            if (connection.responseCode != HttpURLConnection.HTTP_OK || !isLibrary(connection.url)) {
                return JSObject().put("failure", REFUSED)
            }
            return write(call, connection)
        } finally {
            connection.disconnect()
        }
    }

    private fun write(call: PluginCall, connection: HttpURLConnection): JSObject {
        // `getLong` of the call knows only what is too long for an Int, and says nothing about any smaller number.
        val most = call.data.optLong("maxSize")
        val whole = connection.contentLengthLong
        if (whole > most) return JSObject().put("failure", TOO_LARGE)
        folder.mkdirs()
        val file = File.createTempFile("book", null, folder)
        var loaded = 0L
        var told = 0L
        connection.inputStream.use { from ->
            file.outputStream().use { to ->
                val piece = ByteArray(PIECE_BYTES)
                while (true) {
                    val count = from.read(piece)
                    if (count < 0) break
                    loaded += count
                    if (loaded > most || current.get() !== call) {
                        file.delete()
                        return JSObject().put("failure", if (loaded > most) TOO_LARGE else STOPPED)
                    }
                    to.write(piece, 0, count)
                    if (loaded - told >= TELL_EVERY_BYTES) {
                        told = loaded
                        call.resolve(JSObject().put("loaded", loaded).put("whole", whole))
                    }
                }
            }
        }
        // Capacitor answers this address of the page with the file.
        return JSObject().put("address", Bridge.CAPACITOR_FILE_START + file.path)
    }

    private companion object {
        /** archive.org sends to one of its many servers, where the file lies. */
        fun isLibrary(address: URL) = address.protocol == "https" &&
            (address.host == "www.gutenberg.org" || address.host == "archive.org" || address.host.endsWith(".archive.org"))

        const val MOST_SILENCE_MS = 30_000
        const val PIECE_BYTES = 64 * 1024
        const val TELL_EVERY_BYTES = 128 * 1024

        const val NOT_REACHED = "notReached"
        const val REFUSED = "refused"
        const val TOO_LARGE = "tooLarge"
        const val STOPPED = "stopped"
    }
}
