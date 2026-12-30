package com.hoglit.app.car

import com.hoglit.app.R
import com.hoglit.app.sound.SoundSession

/** One recording, as a car shows it. */
data class CarBook(val id: String, val title: String, val author: String)

/** Some recordings under one heading. */
data class CarShelf(val title: String, val books: List<CarBook>)

/**
 * Where the page and the car meet, as `Stage` is for the sound. The page plays, so without a page there is nothing to choose from.
 * Only used on the main thread.
 */
object CarDesk {
    /** `null` while no page runs. */
    var shelves: List<CarShelf>? = null
        set(value) {
            field = value
            service?.showAnew()
        }

    /** The service, while a car is there. */
    var service: CarService? = null

    /** Takes a wish to the page: a book, or the words that somebody has said. `null` while no page runs. */
    var ask: ((bookId: String?, words: String?) -> Unit)? = null
        set(value) {
            field = value
            val words = said ?: return
            value ?: return
            said = null
            value(null, words)
        }

    /** What was said to the phone while no page was ready. */
    private var said: String? = null

    /** Somebody has told the phone to play something with this app, and the app comes to the front for it. */
    fun hear(words: String) {
        ask?.invoke(null, words) ?: run { said = words }
    }

    fun play(bookId: String) {
        if (bookId == CarService.HINT && ask != null) complain(R.string.car_no_books) else askFor(bookId, null)
    }

    /** Without words the last recording goes on. */
    fun find(words: String) = askFor(null, words)

    private fun askFor(bookId: String?, words: String?) {
        ask?.invoke(bookId, words) ?: complain(R.string.car_open_app)
    }

    /** Without a car nobody would see it. */
    private fun complain(sentence: Int) {
        service?.let { SoundSession.complain(it.getString(sentence)) }
    }
}
