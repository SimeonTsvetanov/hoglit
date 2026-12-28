package com.hoglit.app.trial

import android.app.Activity
import android.app.Application
import android.content.ContentProvider
import android.content.ContentValues
import android.net.Uri
import android.os.Bundle

/** Starts the measure of the movement when the app was started for it, with the row that a hold on its icon shows. */
class MeterStart : ContentProvider(), Application.ActivityLifecycleCallbacks {
    override fun onCreate(): Boolean {
        (context?.applicationContext as? Application)?.registerActivityLifecycleCallbacks(this)
        return true
    }

    override fun onActivityStarted(activity: Activity) {
        if (activity.intent.action != ACTION) return
        activity.intent.action = null // once: the app starts again whenever it comes back
        FrameMeter(activity).begin()
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivityStopped(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    override fun onActivityDestroyed(activity: Activity) = Unit

    override fun query(uri: Uri, what: Array<String>?, where: String?, with: Array<String>?, order: String?) = null

    override fun getType(uri: Uri) = null

    override fun insert(uri: Uri, values: ContentValues?) = null

    override fun delete(uri: Uri, where: String?, with: Array<String>?) = 0

    override fun update(uri: Uri, values: ContentValues?, where: String?, with: Array<String>?) = 0

    private companion object {
        /** The same word as in res/xml/shortcuts.xml. */
        const val ACTION = "com.hoglit.app.trial.METER"
    }
}
