package com.hoglit.app.copy

import android.database.sqlite.SQLiteException
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

/**
 * The native half of `packages/platform/src/storage/phone-copy.ts`: a second copy of every record, in the app's own folder. Android empties
 * the storage of a web view when the phone runs out of space, and never this one. It goes with the app, and no backup takes it along.
 *
 * Capacitor calls these one after the other, never on the main thread.
 */
@CapacitorPlugin(name = "Copy")
class CopyPlugin : Plugin() {
    private val table by lazy { CopyTable(context) }
    private val places by lazy { KeptPlaces(context) }

    @PluginMethod
    fun readAll(call: PluginCall) = answer(call) {
        val cells = JSArray()
        table.readAll().forEach { (key, json) -> cells.put(JSArray().put(key).put(json)) }
        JSObject().put("cells", cells)
    }

    @PluginMethod
    fun write(call: PluginCall) = answer(call) {
        table.write(cellsOf(call), isAll = false)
        null
    }

    @PluginMethod
    fun replaceAll(call: PluginCall) = answer(call) {
        table.write(cellsOf(call), isAll = true)
        null
    }

    @PluginMethod
    fun readPlaces(call: PluginCall) = call.resolve(JSObject().put("text", places.read()))

    @PluginMethod
    fun keepPlaces(call: PluginCall) =
        if (places.keep(call.getString("text").orEmpty())) call.resolve() else call.reject("The places were not kept")

    override fun handleOnDestroy() = table.close()

    private fun answer(call: PluginCall, work: () -> JSObject?) {
        try {
            work()?.let(call::resolve) ?: call.resolve()
        } catch (refused: SQLiteException) {
            call.reject("The second copy was not reached", refused)
        }
    }

    /** Each is a list of a key and its JSON, or of a key alone for a record that goes. */
    private fun cellsOf(call: PluginCall): List<Pair<String, String?>> {
        val cells = call.getArray("cells") ?: JSArray()
        return List(cells.length()) { at ->
            val cell: JSONArray = cells.getJSONArray(at)
            cell.getString(0) to if (cell.isNull(1)) null else cell.getString(1)
        }
    }
}
