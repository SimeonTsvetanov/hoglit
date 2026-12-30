package com.hoglit.app.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.graphics.Color
import android.os.Bundle
import android.util.TypedValue.COMPLEX_UNIT_DIP
import android.util.TypedValue.applyDimension
import android.view.Gravity
import android.widget.FrameLayout
import android.widget.LinearLayout
import java.time.LocalDate

/**
 * Shows the widget in each of its sizes, one below the other. With the extra `pin` it asks the home screen to take one instead, which
 * a reader does with a long press.
 */
class WidgetLook : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (intent.hasExtra("pin")) {
            val widget = ComponentName(this, HedgehogWidget::class.java)
            AppWidgetManager.getInstance(this).requestPinAppWidget(widget, null, null)
            return
        }
        val day = WidgetNote(this).of(LocalDate.now())
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.GRAY)
        }
        val sizes = listOf(
            Triple(HedgehogWidget.drawWide(this, day, isHigh = true, isRoomy = true), 360, 172),
            Triple(HedgehogWidget.drawWide(this, day, isHigh = false, isRoomy = false), 270, 130),
            Triple(HedgehogWidget.drawSmall(this, day), 172, 172),
        )
        for ((views, width, height) in sizes) {
            val place = LinearLayout.LayoutParams(inPixels(width), inPixels(height)).apply { bottomMargin = inPixels(16) }
            val frame = FrameLayout(this)
            frame.addView(views.apply(applicationContext, frame))
            column.addView(frame, place)
        }
        setContentView(column)
    }

    private fun inPixels(size: Int) = applyDimension(COMPLEX_UNIT_DIP, size.toFloat(), resources.displayMetrics).toInt()
}
