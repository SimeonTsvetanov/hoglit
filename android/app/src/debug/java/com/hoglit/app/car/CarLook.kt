package com.hoglit.app.car

import android.app.Activity
import android.content.ComponentName
import android.os.Bundle
import android.support.v4.media.MediaBrowserCompat
import android.support.v4.media.MediaBrowserCompat.MediaItem
import android.support.v4.media.session.MediaControllerCompat
import android.widget.Button
import android.widget.LinearLayout

/** Asks for the recordings as a car does, and shows a button for each. The emulator has no car. */
class CarLook : Activity() {
    private lateinit var browser: MediaBrowserCompat
    private lateinit var column: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            fitsSystemWindows = true
        }
        setContentView(column)
        val connected = object : MediaBrowserCompat.ConnectionCallback() {
            override fun onConnected() = browser.subscribe(browser.root, shelves)
        }
        browser = MediaBrowserCompat(this, ComponentName(this, CarService::class.java), connected, null)
        browser.connect()
    }

    override fun onDestroy() {
        browser.disconnect()
        super.onDestroy()
    }

    private val shelves = object : MediaBrowserCompat.SubscriptionCallback() {
        override fun onChildrenLoaded(parentId: String, children: List<MediaItem>) {
            for (shelf in children) browser.subscribe(shelf.mediaId!!, booksOf(shelf))
        }
    }

    private fun booksOf(shelf: MediaItem) = object : MediaBrowserCompat.SubscriptionCallback() {
        override fun onChildrenLoaded(parentId: String, children: List<MediaItem>) {
            for (book in children) show("${shelf.description.title}: ${book.description.title}", book.mediaId!!)
        }
    }

    private fun show(name: String, id: String) {
        val controls = MediaControllerCompat(this, browser.sessionToken).transportControls
        column.addView(
            Button(this).apply {
                text = name
                isAllCaps = false
                setOnClickListener { controls.playFromMediaId(id, null) }
            },
        )
    }
}
