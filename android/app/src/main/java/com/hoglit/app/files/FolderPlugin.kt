package com.hoglit.app.files

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import androidx.activity.result.ActivityResult
import com.getcapacitor.Bridge
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * The native half of `packages/platform/src/files/android-folder.ts`: the folder that the reader has chosen for books. We ask for
 * reading only, and Android remembers it: there is nothing for us to write down.
 */
@CapacitorPlugin(name = "Folder")
class FolderPlugin : Plugin() {
    private val resolver get() = context.contentResolver

    /** The window of the system for choosing a folder. The answer is the name of the new one, or nothing when it was closed. */
    @PluginMethod
    fun choose(call: PluginCall) = startActivityForResult(call, Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), "takeChosen")

    @ActivityCallback
    private fun takeChosen(call: PluginCall?, result: ActivityResult) {
        val chosen = result.data?.data
        if (call == null) return // the app was ended meanwhile, and the page that asked is gone
        if (result.resultCode != Activity.RESULT_OK || chosen == null) return call.resolve()
        execute {
            // The new one first: if Android refuses it, the reader still has the one before.
            resolver.takePersistableUriPermission(chosen, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            letGoOfAllBut(chosen)
            answer(call, chosen, withFiles = false)
        }
    }

    /** The name of the folder, and with `withFiles` what lies in it. Nothing when there is none. */
    @PluginMethod
    fun look(call: PluginCall) = execute {
        val folder = folders().firstOrNull { it.isReadPermission }?.uri
        if (folder == null) call.resolve() else answer(call, folder, call.getBoolean("withFiles", false) == true)
    }

    @PluginMethod
    fun leave(call: PluginCall) = execute {
        letGoOfAllBut(null)
        call.resolve()
    }

    /** The folders that Android remembers for us. A single book that is read where it lies is remembered too, and is none. */
    private fun folders() = resolver.persistedUriPermissions.filter { DocumentsContract.isTreeUri(it.uri) }

    private fun letGoOfAllBut(kept: Uri?) = folders().filter { it.uri != kept }.forEach {
        resolver.releasePersistableUriPermission(it.uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }

    private fun answer(call: PluginCall, tree: Uri, withFiles: Boolean) {
        val root = DocumentsContract.getTreeDocumentId(tree)
        try {
            val answer = JSObject()
            nameOf(DocumentsContract.buildDocumentUriUsingTree(tree, root))?.let { answer.put("name", it) }
            if (withFiles) answer.put("files", JSArray(listFiles(tree, root)))
            call.resolve(answer)
        } catch (_: RuntimeException) {
            call.resolve() // the folder was removed, or its card pulled out: there is none now
        }
    }

    private fun nameOf(folder: Uri): String? =
        resolver.query(folder, arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)?.use {
            if (it.moveToFirst()) it.getString(0) else null
        }

    /** Every file in the folder and in those inside it. One after another and without calling itself: a folder can be deep. */
    private fun listFiles(tree: Uri, root: String): List<JSObject> {
        val columns = arrayOf(
            Document.COLUMN_DOCUMENT_ID,
            Document.COLUMN_DISPLAY_NAME,
            Document.COLUMN_MIME_TYPE,
            Document.COLUMN_SIZE,
        )
        val files = mutableListOf<JSObject>()
        val folders = ArrayDeque(listOf(root))
        while (folders.isNotEmpty()) {
            val folder = folders.removeFirst()
            val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, folder)
            resolver.query(children, columns, null, null, null)?.use {
                while (it.moveToNext()) {
                    val id = it.getString(0)
                    if (it.getString(2) == Document.MIME_TYPE_DIR) folders.add(id)
                    else files.add(
                        describe(DocumentsContract.buildDocumentUriUsingTree(tree, id), it.getString(1), it.getLong(3))
                            .put("folder", folder),
                    )
                }
            }
        }
        return files
    }

    private fun describe(place: Uri, name: String?, size: Long): JSObject =
        JSObject()
            .put("name", name.orEmpty())
            .put("size", size)
            // Capacitor answers this address of the page with the file, also with a part of it.
            .put("address", Bridge.CAPACITOR_CONTENT_START + place.toString().removePrefix("content:/"))
}
