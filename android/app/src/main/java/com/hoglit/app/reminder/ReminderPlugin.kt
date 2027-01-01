package com.hoglit.app.reminder

import android.Manifest
import android.app.NotificationManager
import android.content.Intent
import android.os.Build
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.IOException

/** The native half of `packages/platform/src/reminder/android.ts`: keeps the plan of the page, and lets Android ask the reader. */
@CapacitorPlugin(
    name = "Reminder",
    permissions = [Permission(alias = ReminderPlugin.NOTICES, strings = [Manifest.permission.POST_NOTIFICATIONS])],
)
class ReminderPlugin : Plugin() {
    @PluginMethod
    fun leave(call: PluginCall) = call.resolve(JSObject().put("leave", readLeave()))

    /** Android asks twice at most, and answers by itself from then on. Before Android 13 nobody is asked. */
    @PluginMethod
    fun ask(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || readLeave() == GIVEN) return leave(call)
        requestPermissionForAlias(NOTICES, call, "hearAnswer")
    }

    @PermissionCallback
    private fun hearAnswer(call: PluginCall) = leave(call)

    @PluginMethod
    fun openSettings(call: PluginCall) {
        activity.startActivity(
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName),
        )
        call.resolve()
    }

    @PluginMethod
    fun plan(call: PluginCall) {
        try {
            ReminderPlan(context).keep(call.getArray("reminders"))
        } catch (full: IOException) {
            return call.reject("The phone keeps the reminders that it has", full)
        }
        ReminderReceiver.takeAway(context)
        ReminderReceiver.wakeForNext(context)
        call.resolve()
    }

    /** The words of `ReminderLeave` in the page. */
    private fun readLeave(): String {
        if (context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()) return GIVEN
        val wasNeverAsked =
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState(NOTICES) == PermissionState.PROMPT
        return if (wasNeverAsked) "open" else "refused"
    }

    companion object {
        const val NOTICES = "notices"
        private const val GIVEN = "given"
    }
}
