package com.hoglit.app.files

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import android.provider.OpenableColumns
import android.widget.Toast
import androidx.activity.result.ActivityResult
import com.getcapacitor.Bridge
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException

/**
 * The native half of `packages/platform/src/files/android-folder.ts`: the folder that the reader has chosen for books. Android
 * remembers it: there is nothing for us to write down. We read it, and write into it only the copy of a file that the reader adds
 * with the app. Nothing in it is ever changed or removed.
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
            resolver.takePersistableUriPermission(chosen, READ_AND_WRITE)
            letGoOfAllBut(chosen)
            answer(call, chosen, withFiles = false)
        }
    }

    /** The name of the folder, and with `withFiles` what lies in it. Nothing when there is none. */
    @PluginMethod
    fun look(call: PluginCall) = execute {
        val folder = resolver.persistedUriPermissions.firstOrNull { it.isReadPermission }?.uri
        if (folder == null) call.resolve() else answer(call, folder, call.getBoolean("withFiles", false) == true)
    }

    @PluginMethod
    fun leave(call: PluginCall) = execute {
        letGoOfAllBut(null)
        call.resolve()
    }

    private fun letGoOfAllBut(kept: Uri?) = resolver.persistedUriPermissions.filter { it.uri != kept }.forEach {
        resolver.releasePersistableUriPermission(it.uri, READ_AND_WRITE)
    }

    /**
     * The file window of the system. What the reader picks there is copied into the folder, and the answer lists each file as
     * it lies there now. A folder that was chosen for reading only answers with `canWrite` false, and no window opens.
     */
    @PluginMethod
    fun add(call: PluginCall) {
        if (writableFolder() == null) return call.resolve(JSObject().put("canWrite", false))
        val pick = Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
            .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        startActivityForResult(call, pick, "takePicked")
    }

    @ActivityCallback
    private fun takePicked(call: PluginCall?, result: ActivityResult) {
        if (call == null) return // the app was ended meanwhile, and the page that asked is gone
        val picked = if (result.resultCode == Activity.RESULT_OK) pickedIn(result.data) else emptyList()
        val tree = writableFolder()
        if (picked.isEmpty() || tree == null) return call.resolve(JSObject().put("canWrite", tree != null))
        // A long recording takes a moment, and until it is there the shelf has nothing to show.
        call.getString("notice")?.let { Toast.makeText(context, it, Toast.LENGTH_SHORT).show() }
        execute {
            val files = JSArray()
            val failed = JSArray()
            for (file in picked) {
                val name = nameAndSizeOf(file).first
                try {
                    files.put(putInto(tree, file))
                } catch (_: IOException) {
                    failed.put(name)
                } catch (_: RuntimeException) {
                    failed.put(name) // the place it came from, or the folder, does not answer any more
                }
            }
            call.resolve(JSObject().put("canWrite", true).put("files", files).put("failed", failed))
        }
    }

    private fun writableFolder(): Uri? =
        resolver.persistedUriPermissions.firstOrNull { it.isReadPermission && it.isWritePermission }?.uri

    private fun pickedIn(answer: Intent?): List<Uri> {
        val several = answer?.clipData ?: return listOfNotNull(answer?.data)
        return (0 until several.itemCount).map { several.getItemAt(it).uri }
    }

    /**
     * Copies a file into the folder, unless it lies in it already or one of its name and size does. Half a copy is removed
     * again. The answer describes the file in the folder.
     */
    private fun putInto(tree: Uri, file: Uri): JSObject {
        val root = DocumentsContract.getTreeDocumentId(tree)
        val (name, size) = nameAndSizeOf(file)
        val own = if (file.authority == tree.authority && DocumentsContract.isDocumentUri(context, file)) {
            DocumentsContract.getDocumentId(file).takeIf { it.startsWith("$root/") }
        } else {
            null
        }
        val there = own ?: findSame(tree, root, name, size)
        if (there != null) {
            return describe(DocumentsContract.buildDocumentUriUsingTree(tree, there), name, size).put("folder", root)
        }
        val folder = DocumentsContract.buildDocumentUriUsingTree(tree, root)
        // With this type Android keeps the name as it is, ending included.
        val copy = DocumentsContract.createDocument(resolver, folder, "application/octet-stream", name)
            ?: throw IOException("The folder takes no new file.")
        try {
            val from = resolver.openInputStream(file) ?: throw IOException("The file does not open.")
            from.use { input ->
                val to = resolver.openOutputStream(copy) ?: throw IOException("The copy does not open.")
                to.use { output -> input.copyTo(output) }
            }
        } catch (cause: IOException) {
            DocumentsContract.deleteDocument(resolver, copy)
            throw cause
        }
        // Android may have given it another name, when one of this name lay there.
        return describe(copy, nameAndSizeOf(copy).first, size).put("folder", root)
    }

    private fun nameAndSizeOf(file: Uri): Pair<String, Long> =
        resolver.query(file, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use {
            if (it.moveToFirst()) Pair(it.getString(0).orEmpty(), it.getLong(1)) else null
        } ?: Pair(file.lastPathSegment.orEmpty(), 0L)

    /** The file directly in the folder that has this name and this size, if there is one. */
    private fun findSame(tree: Uri, root: String, name: String, size: Long): String? {
        val columns = arrayOf(Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_SIZE)
        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, root)
        resolver.query(children, columns, null, null, null)?.use {
            while (it.moveToNext()) if (it.getString(1) == name && it.getLong(2) == size) return it.getString(0)
        }
        return null
    }

    private fun answer(call: PluginCall, tree: Uri, withFiles: Boolean) {
        val root = DocumentsContract.getTreeDocumentId(tree)
        try {
            val answer = JSObject()
            nameOf(DocumentsContract.buildDocumentUriUsingTree(tree, root))?.let { answer.put("name", it) }
            answer.put("canWrite", tree == writableFolder())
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

    private companion object {
        const val READ_AND_WRITE = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
    }
}
