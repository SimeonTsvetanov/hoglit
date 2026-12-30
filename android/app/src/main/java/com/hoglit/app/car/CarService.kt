package com.hoglit.app.car

import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Process
import android.support.v4.media.MediaBrowserCompat.MediaItem
import android.support.v4.media.MediaDescriptionCompat
import android.support.v4.media.session.MediaSessionCompat
import androidx.media.MediaBrowserServiceCompat
import com.hoglit.app.R
import com.hoglit.app.sound.SoundSession
import com.hoglit.app.sound.Stage

/**
 * Shows the recordings in a car with Android Auto, which finds the app by this service. It only lists them: what is chosen comes in
 * at the session, and the page plays it.
 */
class CarService : MediaBrowserServiceCompat() {
    override fun onCreate() {
        super.onCreate()
        sessionToken = MediaSessionCompat.Token.fromToken(SoundSession.of(this).sessionToken)
        if (Stage.playing == null) SoundSession.rest()
        CarDesk.service = this
    }

    override fun onDestroy() {
        CarDesk.service = null
        super.onDestroy()
    }

    /** What stands on somebody's shelf is nobody's business, so only Android itself and what came with the phone may look. */
    override fun onGetRoot(clientPackageName: String, clientUid: Int, rootHints: Bundle?): BrowserRoot? {
        // Android asks what it could offer after a restart of the phone. Nothing: no page runs then.
        if (rootHints?.getBoolean(BrowserRoot.EXTRA_RECENT) == true) return null
        return if (mayLook(clientUid)) BrowserRoot(ROOT, null) else null
    }

    /** Android Auto comes with every phone since Android 10. */
    private fun mayLook(uid: Int): Boolean {
        if (uid == Process.myUid() || uid == Process.SYSTEM_UID) return true
        return packageManager.getPackagesForUid(uid).orEmpty().any { name ->
            try {
                packageManager.getApplicationInfo(name, 0).flags and ApplicationInfo.FLAG_SYSTEM != 0
            } catch (_: PackageManager.NameNotFoundException) {
                false // Android does not show us this app, so it is not one of its own
            }
        }
    }

    /** First the shelves, because a car shows only headings there, and then the books of one. */
    override fun onLoadChildren(parentId: String, result: Result<List<MediaItem>>) {
        val shelves = CarDesk.shelves
        val filled = shelves.orEmpty().filter { it.books.isNotEmpty() }
        result.sendResult(
            when {
                filled.isEmpty() && parentId == ROOT -> listOf(shelf(0, getString(R.string.car_books)))
                filled.isEmpty() -> listOf(if (shelves == null) hint(R.string.car_open_app) else hint(R.string.car_no_books))
                parentId == ROOT -> filled.mapIndexed { index, one -> shelf(index, one.title) }
                else -> filled.getOrNull(parentId.toIntOrNull() ?: 0)?.books.orEmpty().map(::book)
            },
        )
    }

    /** The page has come, has gone, or has other books. */
    fun showAnew() {
        notifyChildrenChanged(ROOT)
        for (index in 0 until MOST_SHELVES) notifyChildrenChanged(index.toString())
    }

    private fun shelf(index: Int, title: String) = item(index.toString(), title, null, MediaItem.FLAG_BROWSABLE)

    private fun book(book: CarBook) = item(book.id, book.title, book.author, MediaItem.FLAG_PLAYABLE)

    /** A sentence in the place of the books. Whoever touches it hears it again. */
    private fun hint(sentence: Int) = item(HINT, getString(sentence), null, MediaItem.FLAG_PLAYABLE)

    private fun item(id: String, title: String, below: String?, flag: Int) =
        MediaItem(MediaDescriptionCompat.Builder().setMediaId(id).setTitle(title).setSubtitle(below).build(), flag)

    companion object {
        private const val ROOT = "root"

        /** The id of the hint. No book has it. */
        const val HINT = "hint"

        /** A car shows no more headings. */
        private const val MOST_SHELVES = 4
    }
}
