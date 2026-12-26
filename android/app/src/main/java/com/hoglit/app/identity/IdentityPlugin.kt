package com.hoglit.app.identity

import androidx.core.content.ContextCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.GetCredentialUnsupportedException
import androidx.credentials.exceptions.NoCredentialException
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException

/**
 * The native half of `packages/platform/src/identity/android.ts`: shows the Google accounts of the phone, and brings
 * the proof of which one the reader chose. Nothing is asked before the reader taps the button.
 */
@CapacitorPlugin(name = "Identity")
class IdentityPlugin : Plugin() {
    /** Answers with `proof`, with `isImpossible` when the phone knows no account, or with nothing when the reader closed it. */
    @PluginMethod
    fun ask(call: PluginCall) {
        val clientId = call.getString("clientId") ?: return call.reject("No client id was given.")
        val nonce = call.getString("nonce") ?: return call.reject("No nonce was given.")
        val option = GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build()
        CredentialManager.create(context).getCredentialAsync(
            activity,
            GetCredentialRequest.Builder().addCredentialOption(option).build(),
            null, // nothing else ends the question: the reader closes the window
            ContextCompat.getMainExecutor(context),
            object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
                override fun onResult(result: GetCredentialResponse) = answer(call, result)

                override fun onError(e: GetCredentialException) = refuse(call, e)
            },
        )
    }

    private fun answer(call: PluginCall, result: GetCredentialResponse) {
        val credential = result.credential
        val isOfGoogle = credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        if (!isOfGoogle) return call.reject("The phone answered with something that is no Google account.")
        try {
            // Only the proof. The name and the address that come beside it are not read.
            call.resolve(JSObject().put("proof", GoogleIdTokenCredential.createFrom(credential.data).idToken))
        } catch (error: GoogleIdTokenParsingException) {
            call.reject("The answer of Google cannot be read.", error)
        }
    }

    private fun refuse(call: PluginCall, error: GetCredentialException) = when (error) {
        is GetCredentialCancellationException -> call.resolve()
        is NoCredentialException,
        is GetCredentialProviderConfigurationException,
        is GetCredentialUnsupportedException,
        -> call.resolve(JSObject().put("isImpossible", true))
        else -> call.reject("Google did not answer.", error)
    }
}
