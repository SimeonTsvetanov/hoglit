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
 * Shows the widget in each of its sizes, one below the other, as a home screen that has said its size and does not know it when it
 * draws: that one takes the smallest of what it was given. With the extra `pin` it asks the home screen to take one instead, which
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
        for ((width, height) in listOf(360 to 172, 270 to 130, 172 to 172)) {
            val said = Bundle().apply {
                putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, width)
                putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, height)
            }
            val views = HedgehogWidget.draw(this, day, said)
            val place = LinearLayout.LayoutParams(inPixels(width), inPixels(height)).apply { bottomMargin = inPixels(16) }
            val frame = FrameLayout(this)
            frame.addView(views.apply(applicationContext, frame))
            column.addView(frame, place)
        }
        setContentView(column)
    }

    private fun inPixels(size: Int) = applyDimension(COMPLEX_UNIT_DIP, size.toFloat(), resources.displayMetrics).toInt()
}
