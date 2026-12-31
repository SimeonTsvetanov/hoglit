package com.hoglit.app.copy

import android.annotation.SuppressLint
import android.content.Context

/**
 * Where the books lie that the app has not copied, as the page writes it (`packages/platform/src/storage/files/place-memory.ts`). Without
 * it a book on the shelf has no file.
 */
class KeptPlaces(context: Context) {
    private val kept = context.getSharedPreferences("places", Context.MODE_PRIVATE)

    fun read(): String? = kept.getString(KEY, null)

    /**
     * Returns whether the text is on the disk. It is waited for, unlike elsewhere: the reader may swipe the app away right after adding a
     * book. The caller is not on the main thread.
     */
    @SuppressLint("UseKtx") // the short form does not say whether it was kept
    fun keep(text: String): Boolean = kept.edit().putString(KEY, text).commit()

    private companion object {
        const val KEY = "places"
    }
}
