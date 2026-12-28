package com.alaminhardwareacademy.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicBoolean

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private var hishabDeskContainer: LinearLayout? = null
    private var hishabDeskWebView: WebView? = null
    private var popupContainer: LinearLayout? = null
    private var popupWebView: WebView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private val appUrl: String = BuildConfig.ACADEMY_APP_URL
    private val appHost: String = Uri.parse(appUrl).host?.lowercase().orEmpty()
    private val hishabDeskUrl: String = "https://alaminsarkar-bsc.github.io/AB-Combo/"
    private val frameDispatchInFlight = AtomicBoolean(false)

    // Native Chrome Custom Tabs Google OAuth state (bypasses WebView 400/403 blocks)
    private var pendingAuthNonce: String? = null
    private var pendingAuthPayload: Triple<String, String, String>? = null
    private var pageReadyForBridge = false

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) {
            launchMediaProjectionPrompt()
        }

    private val screenCaptureLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val data = result.data
            if (result.resultCode == RESULT_OK && data != null) {
                val serviceIntent = Intent(this, ScreenCaptureService::class.java).apply {
                    action = ScreenCaptureService.ACTION_START
                    putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                    putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, data)
                }
                ContextCompat.startForegroundService(this, serviceIntent)
            } else {
                dispatchCaptureEvent("denied", "")
            }
        }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback ?: return@registerForActivityResult
            filePathCallback = null
            if (result.resultCode == RESULT_OK) {
                val data = result.data
                val uris: Array<Uri>? = when {
                    data?.clipData != null -> {
                        val count = data.clipData!!.itemCount
                        Array(count) { i -> data.clipData!!.getItemAt(i).uri }
                    }
                    data?.data != null -> arrayOf(data.data!!)
                    else -> null
                }
                callback.onReceiveValue(uris)
            } else {
                callback.onReceiveValue(null)
            }
        }

    private val runtimePermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            val req = pendingWebPermissionRequest ?: return@registerForActivityResult
            pendingWebPermissionRequest = null
            val grantList = mutableListOf<String>()
            req.resources.forEach { res ->
                when (res) {
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE -> {
                        if (hasPermission(Manifest.permission.CAMERA)) grantList.add(res)
                    }
                    PermissionRequest.RESOURCE_AUDIO_CAPTURE -> {
                        if (hasPermission(Manifest.permission.RECORD_AUDIO)) grantList.add(res)
                    }
                    else -> grantList.add(res)
                }
            }
            if (grantList.isNotEmpty()) {
                req.grant(grantList.toTypedArray())
            } else {
                req.deny()
            }
        }

    private fun hasPermission(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(this, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    private fun isInternalOrAuthHost(host: String): Boolean {
        val h = host.lowercase()
        return h == appHost ||
            h == "google.com" ||
            h == "accounts.google.com" ||
            h == "accounts.youtube.com" ||
            h.endsWith(".google.com") ||
            h.endsWith(".googleapis.com") ||
            h.endsWith(".googleusercontent.com") ||
            h.endsWith(".gstatic.com") ||
            h.endsWith(".firebaseapp.com") ||
            h.endsWith(".web.app") ||
            h.endsWith(".run.app") ||
            h.endsWith(".pages.dev") ||
            h == "alaminsarkar-bsc.github.io"
    }

    private fun buildCleanChromeUserAgent(baseUa: String): String {
        return baseUa
            .replace("; wv", "")
            .replace(Regex("\\s+Version/\\d+(?:\\.\\d+)*"), "")
            .replace(Regex("\\s+AlAminAcademyAndroid/\\S+"), "")
            .trim()
    }

    private fun buildAuthCompatibleUserAgent(baseUa: String): String {
        return "${buildCleanChromeUserAgent(baseUa)} AlAminAcademyAndroid/${BuildConfig.VERSION_NAME}"
    }

    private fun openSafeExternalHttpsUrl(rawUrl: String) {
        val uri = try {
            Uri.parse(rawUrl.trim())
        } catch (_: Exception) {
            return
        }
        val scheme = uri.scheme?.lowercase().orEmpty()
        val host = uri.host?.lowercase().orEmpty()
        if (scheme != "https" || host == "alaminsarkar-bsc.github.io") return
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
            // No external browser available
        }
    }

    private fun launchNativeGoogleBottomSheet(nonce: String) {
        if (!Regex("^[A-Za-z0-9_-]{16,128}$").matches(nonce)) return
        val webClientId = BuildConfig.WEB_OAUTH_CLIENT_ID.trim()
        if (webClientId.isEmpty()) {
            launchChromeCustomTabForAuth(nonce)
            return
        }

        pendingAuthNonce = nonce
        pendingAuthPayload = null

        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(webClientId)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        lifecycleScope.launch {
            try {
                val credentialManager = CredentialManager.create(this@MainActivity)
                val result = credentialManager.getCredential(
                    context = this@MainActivity,
                    request = request
                )
                val credential = result.credential
                if (credential is CustomCredential &&
                    credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                ) {
                    val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
                    val idToken = googleCred.idToken
                    if (idToken.isNotEmpty()) {
                        pendingAuthNonce = null
                        dispatchGoogleAuthEvent(idToken, "", nonce, "")
                        return@launch
                    }
                }
                launchChromeCustomTabForAuth(nonce)
            } catch (_: GetCredentialCancellationException) {
                pendingAuthNonce = null
            } catch (_: GoogleIdTokenParsingException) {
                launchChromeCustomTabForAuth(nonce)
            } catch (_: GetCredentialException) {
                // Gracefully fall back if Play Services lacks SHA-1 registration or device support
                launchChromeCustomTabForAuth(nonce)
            } catch (_: Exception) {
                launchChromeCustomTabForAuth(nonce)
            }
        }
    }

    private fun launchChromeCustomTabForAuth(nonce: String) {
        if (!Regex("^[A-Za-z0-9_-]{16,128}$").matches(nonce)) return
        val baseUri = Uri.parse(appUrl)
        val authUri = Uri.Builder()
            .scheme("https")
            .encodedAuthority(baseUri.encodedAuthority)
            .path("/")
            .appendQueryParameter("apk_auth", "1")
            .appendQueryParameter("nonce", nonce)
            .build()

        pendingAuthNonce = nonce
        pendingAuthPayload = null

        try {
            val colorScheme = CustomTabColorSchemeParams.Builder()
                .setToolbarColor(0xFF0B1F4D.toInt())
                .build()
            val customTabsIntent = CustomTabsIntent.Builder()
                .setDefaultColorSchemeParams(colorScheme)
                .setShowTitle(true)
                .build()
            customTabsIntent.launchUrl(this, authUri)
        } catch (_: Exception) {
            // Fallback to default browser if Chrome Custom Tabs provider is missing
            openSafeExternalHttpsUrl(authUri.toString())
        }
    }

    private fun parseAuthDeepLink(uri: Uri?): Boolean {
        if (uri == null) return false
        if (uri.scheme?.lowercase() != "alaminacademy" || uri.host?.lowercase() != "auth") {
            return false
        }

        // Support both fragment (#id_token=...) and query (?id_token=...) parameters
        val params = mutableMapOf<String, String>()
        val rawFragment = uri.encodedFragment.orEmpty()
        val rawQuery = uri.encodedQuery.orEmpty()
        listOf(rawFragment, rawQuery).forEach { part ->
            if (part.isNotEmpty()) {
                part.split("&").forEach { pair ->
                    val eqIdx = pair.indexOf('=')
                    if (eqIdx > 0) {
                        val k = Uri.decode(pair.substring(0, eqIdx))
                        val v = Uri.decode(pair.substring(eqIdx + 1))
                        params[k] = v
                    }
                }
            }
        }

        val returnedNonce = params["nonce"].orEmpty()
        val idToken = params["id_token"].orEmpty()
        val accessToken = params["access_token"].orEmpty()
        val authError = params["error"].orEmpty()

        val expectedNonce = pendingAuthNonce
        if (expectedNonce.isNullOrEmpty() || returnedNonce != expectedNonce) {
            dispatchGoogleAuthEvent("", "", "", "auth_nonce_mismatch")
            return true
        }
        pendingAuthNonce = null

        if (authError.isNotEmpty()) {
            dispatchGoogleAuthEvent("", "", "", authError)
            return true
        }

        if (idToken.isEmpty() && accessToken.isEmpty()) {
            dispatchGoogleAuthEvent("", "", "", "missing_google_token")
            return true
        }

        if (pageReadyForBridge && ::webView.isInitialized && !isDestroyed) {
            dispatchGoogleAuthEvent(idToken, accessToken, returnedNonce, "")
        } else {
            pendingAuthPayload = Triple(idToken, accessToken, returnedNonce)
        }
        return true
    }

    private fun dispatchGoogleAuthEvent(
        idToken: String,
        accessToken: String,
        nonce: String,
        error: String
    ) {
        runOnUiThread {
            if (!::webView.isInitialized || isDestroyed) return@runOnUiThread
            if (!isTrustedCaptureOrigin()) return@runOnUiThread
            val idJson = JSONObject.quote(idToken)
            val accJson = JSONObject.quote(accessToken)
            val nonceJson = JSONObject.quote(nonce)
            val errJson = JSONObject.quote(error)
            val js =
                "if (typeof window.__onAndroidGoogleAuthResult === 'function') { window.__onAndroidGoogleAuthResult($idJson, $accJson, $nonceJson, $errJson); }"
            webView.evaluateJavascript(js, null)
        }
    }

    private fun closePopupWebView() {
        val popup = popupWebView
        val container = popupContainer
        popupWebView = null
        popupContainer = null
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
            // Ignore flush error
        }
        try {
            if (container != null) {
                rootContainer.removeView(container)
            } else if (popup != null) {
                rootContainer.removeView(popup)
            }
            popup?.stopLoading()
            popup?.loadUrl("about:blank")
            popup?.destroy()
        } catch (_: Exception) {
            // Ignore cleanup error
        }
    }

    private fun closeHishabDeskView() {
        val view = hishabDeskWebView
        val container = hishabDeskContainer
        hishabDeskWebView = null
        hishabDeskContainer = null
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
            // Ignore flush error
        }
        try {
            if (container != null) {
                rootContainer.removeView(container)
            }
            view?.stopLoading()
            view?.loadUrl("about:blank")
            view?.destroy()
        } catch (_: Exception) {
            // Ignore cleanup error
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun showInAppAuthPopup(resultMsg: Message?, showChromeButton: Boolean): Boolean {
        val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
        closePopupWebView()

        val newPopup = WebView(this@MainActivity).apply {
            setBackgroundColor(0xFFFFFFFF.toInt())
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                javaScriptCanOpenWindowsAutomatically = true
                setSupportMultipleWindows(false)
                loadWithOverviewMode = true
                useWideViewPort = true
                userAgentString = buildCleanChromeUserAgent(userAgentString)
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    v: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val scheme = uri.scheme?.lowercase().orEmpty()
                    if (scheme == "http" || scheme == "https") {
                        val host = uri.host.orEmpty()
                        if (isInternalOrAuthHost(host)) {
                            return false
                        }
                    }
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }

                override fun onPageFinished(v: WebView?, url: String?) {
                    try {
                        CookieManager.getInstance().flush()
                    } catch (_: Exception) {
                        // Ignore flush error
                    }
                }

                override fun onReceivedError(
                    v: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    if (request?.isForMainFrame == true) {
                        val hintText = if (showChromeButton) {
                            "উপরের <b>Chrome</b> বাটন চেপে ব্রাউজারে খুলুন অথবা <b>✕</b> চেপে ফিরে যান।"
                        } else {
                            "ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন অথবা <b>✕</b> চেপে ফিরে যান।"
                        }
                        val failHtml = """
                            <!doctype html>
                            <html lang="bn">
                            <head><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
                            <body style="font-family:sans-serif;padding:24px;text-align:center;color:#0f172a">
                              <h3 style="color:#0B1F4D">পেজ লোড হয়নি</h3>
                              <p style="font-size:13px;line-height:1.6">$hintText</p>
                            </body>
                            </html>
                        """.trimIndent()
                        v?.loadDataWithBaseURL(null, failHtml, "text/html", "UTF-8", null)
                    }
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onCloseWindow(window: WebView?) {
                    runOnUiThread { closePopupWebView() }
                }
            }
        }

        CookieManager.getInstance().setAcceptThirdPartyCookies(newPopup, true)

        val density = resources.displayMetrics.density
        val padH = (12 * density).toInt()
        val padV = (8 * density).toInt()

        val topBar = LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(0xFF0B1F4D.toInt())
            setPadding(padH, padV, padH, padV)
        }

        val titleView = TextView(this@MainActivity).apply {
            text = "Sign In"
            setTextColor(0xFFFFFFFF.toInt())
            textSize = 15f
            layoutParams = LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
            )
        }

        val closeBtn = Button(this@MainActivity).apply {
            text = "✕"
            textSize = 15f
            setTextColor(0xFFFFFFFF.toInt())
            setBackgroundColor(0x00000000)
            setOnClickListener {
                closePopupWebView()
            }
        }

        topBar.addView(titleView)
        if (showChromeButton) {
            val chromeBtn = Button(this@MainActivity).apply {
                text = "Chrome"
                isAllCaps = false
                textSize = 12f
                setTextColor(0xFF0B1F4D.toInt())
                setBackgroundColor(0xFFFFFFFF.toInt())
                setPadding(padH, 0, padH, 0)
                setOnClickListener {
                    openSafeExternalHttpsUrl(appUrl)
                    closePopupWebView()
                }
            }
            topBar.addView(chromeBtn)
        }
        topBar.addView(closeBtn)

        val container = LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFFFFFFF.toInt())
            addView(
                topBar,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                )
            )
            addView(
                newPopup,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    0,
                    1f
                )
            )
        }

        popupWebView = newPopup
        popupContainer = container
        rootContainer.addView(
            container,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        transport.webView = newPopup
        resultMsg.sendToTarget()
        return true
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun openHishabDeskInApp() {
        closeHishabDeskView()

        val deskWebView = WebView(this@MainActivity).apply {
            setBackgroundColor(0xFFFFFFFF.toInt())
            isLongClickable = false
            setOnLongClickListener { true }
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                setSupportZoom(false)
                setSupportMultipleWindows(true)
                javaScriptCanOpenWindowsAutomatically = true
                loadWithOverviewMode = true
                useWideViewPort = true
                userAgentString = buildCleanChromeUserAgent(userAgentString)
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(
                    v: WebView?,
                    request: WebResourceRequest?
                ): Boolean {
                    val uri = request?.url ?: return false
                    val scheme = uri.scheme?.lowercase().orEmpty()
                    if (scheme == "http" || scheme == "https") {
                        val host = uri.host.orEmpty()
                        if (isInternalOrAuthHost(host)) {
                            return false
                        }
                    }
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }

                override fun onPageFinished(v: WebView?, url: String?) {
                    try {
                        CookieManager.getInstance().flush()
                    } catch (_: Exception) {
                        // Ignore flush error
                    }
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    view: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    params: FileChooserParams?
                ): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    return try {
                        val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                        fileChooserLauncher.launch(intent)
                        true
                    } catch (_: Exception) {
                        filePathCallback?.onReceiveValue(null)
                        filePathCallback = null
                        false
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest?) {
                    val req = request ?: return
                    val needed = mutableListOf<String>()
                    req.resources.forEach { res ->
                        if (res == PermissionRequest.RESOURCE_VIDEO_CAPTURE &&
                            !hasPermission(Manifest.permission.CAMERA)
                        ) {
                            needed.add(Manifest.permission.CAMERA)
                        }
                        if (res == PermissionRequest.RESOURCE_AUDIO_CAPTURE &&
                            !hasPermission(Manifest.permission.RECORD_AUDIO)
                        ) {
                            needed.add(Manifest.permission.RECORD_AUDIO)
                        }
                    }
                    if (needed.isEmpty()) {
                        runOnUiThread { req.grant(req.resources) }
                    } else {
                        pendingWebPermissionRequest = req
                        runtimePermissionLauncher.launch(needed.toTypedArray())
                    }
                }

                override fun onCreateWindow(
                    view: WebView?,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: Message?
                ): Boolean {
                    return showInAppAuthPopup(resultMsg, showChromeButton = false)
                }

                override fun onCloseWindow(window: WebView?) {
                    runOnUiThread { closePopupWebView() }
                }
            }
        }

        CookieManager.getInstance().setAcceptThirdPartyCookies(deskWebView, true)

        val density = resources.displayMetrics.density
        val padH = (10 * density).toInt()
        val padV = (6 * density).toInt()

        val topBar = LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(0xFF0B1F4D.toInt())
            setPadding(padH, padV, padH, padV)
        }

        val backBtn = Button(this@MainActivity).apply {
            text = "← Back"
            isAllCaps = false
            textSize = 12f
            setTextColor(0xFFFFFFFF.toInt())
            setBackgroundColor(0x28FFFFFF)
            setPadding((10 * density).toInt(), 0, (10 * density).toInt(), 0)
            setOnClickListener {
                closeHishabDeskView()
            }
        }

        val titleView = TextView(this@MainActivity).apply {
            text = "HishabDesk ERP"
            setTextColor(0xFFFFFFFF.toInt())
            textSize = 14f
            setPadding((10 * density).toInt(), 0, 0, 0)
            layoutParams = LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
            )
        }

        val reloadBtn = Button(this@MainActivity).apply {
            text = "↻"
            textSize = 16f
            setTextColor(0xFFFFFFFF.toInt())
            setBackgroundColor(0x00000000)
            setOnClickListener {
                deskWebView.reload()
            }
        }

        topBar.addView(backBtn)
        topBar.addView(titleView)
        topBar.addView(reloadBtn)

        val container = LinearLayout(this@MainActivity).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFFFFFFF.toInt())
            addView(
                topBar,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                )
            )
            addView(
                deskWebView,
                LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    0,
                    1f
                )
            )
        }

        hishabDeskWebView = deskWebView
        hishabDeskContainer = container
        rootContainer.addView(
            container,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        deskWebView.loadUrl(hishabDeskUrl)
    }

    private fun isTrustedCaptureOrigin(): Boolean {
        val currentUrl = webView.url ?: return false
        val uri = Uri.parse(currentUrl)
        val scheme = uri.scheme?.lowercase().orEmpty()
        val host = uri.host?.lowercase().orEmpty()
        return scheme == "https" && host == appHost
    }

    private fun launchMediaProjectionPrompt() {
        try {
            val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            screenCaptureLauncher.launch(manager.createScreenCaptureIntent())
        } catch (e: Exception) {
            dispatchCaptureEvent("error", e.message ?: "MediaProjection চালু করা যায়নি।")
        }
    }

    private fun dispatchCaptureEvent(type: String, message: String) {
        runOnUiThread {
            if (!::webView.isInitialized || isDestroyed) return@runOnUiThread
            if (!isTrustedCaptureOrigin()) return@runOnUiThread
            val typeJson = JSONObject.quote(type)
            val msgJson = JSONObject.quote(message)
            val js = "if (typeof window.__onAndroidScreenCaptureEvent === 'function') { window.__onAndroidScreenCaptureEvent($typeJson, $msgJson); }"
            webView.evaluateJavascript(js, null)
        }
    }

    private fun dispatchCaptureFrame(base64Jpeg: String, width: Int, height: Int) {
        if (!frameDispatchInFlight.compareAndSet(false, true)) return
        runOnUiThread {
            if (!::webView.isInitialized || isDestroyed || !isTrustedCaptureOrigin()) {
                frameDispatchInFlight.set(false)
                return@runOnUiThread
            }
            val js = "if (typeof window.__onAndroidScreenCaptureFrame === 'function') { window.__onAndroidScreenCaptureFrame('$base64Jpeg', $width, $height); }"
            try {
                webView.evaluateJavascript(js) {
                    frameDispatchInFlight.set(false)
                }
            } catch (_: Exception) {
                frameDispatchInFlight.set(false)
            }
        }
    }

    private fun stopScreenCaptureService() {
        try {
            val stopIntent = Intent(this, ScreenCaptureService::class.java).apply {
                action = ScreenCaptureService.ACTION_STOP
            }
            startService(stopIntent)
        } catch (_: Exception) {
            // Ignore if service is not running
        }
    }

    private inner class AndroidScreenCaptureBridge {
        @JavascriptInterface
        fun isSupported(): Boolean = true

        @JavascriptInterface
        fun isCapturing(): Boolean = ScreenCaptureService.isRunning

        @JavascriptInterface
        fun startCapture() {
            runOnUiThread {
                if (!isTrustedCaptureOrigin()) {
                    dispatchCaptureEvent("error", "অননুমোদিত পেজ থেকে স্ক্রিন শেয়ার বন্ধ করা হয়েছে।")
                    return@runOnUiThread
                }
                if (ScreenCaptureService.isRunning) {
                    dispatchCaptureEvent("started", "")
                    return@runOnUiThread
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    !hasPermission(Manifest.permission.POST_NOTIFICATIONS)
                ) {
                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    launchMediaProjectionPrompt()
                }
            }
        }

        @JavascriptInterface
        fun stopCapture() {
            runOnUiThread {
                stopScreenCaptureService()
            }
        }

        @JavascriptInterface
        fun moveToBackground() {
            runOnUiThread {
                if (!isTrustedCaptureOrigin()) return@runOnUiThread
                moveTaskToBack(true)
            }
        }
    }

    private inner class AndroidAppBridge {
        @JavascriptInterface
        fun isAndroidApp(): Boolean = true

        @JavascriptInterface
        fun supportsNativeGoogleAuth(): Boolean = true

        @JavascriptInterface
        fun startGoogleAuth(nonce: String?) {
            val cleanNonce = nonce?.trim().orEmpty()
            if (cleanNonce.isEmpty()) return
            runOnUiThread {
                if (!isTrustedCaptureOrigin()) return@runOnUiThread
                launchNativeGoogleBottomSheet(cleanNonce)
            }
        }

        @JavascriptInterface
        fun openInExternalBrowser(url: String?) {
            val target = url?.trim().orEmpty()
            if (target.isEmpty()) return
            runOnUiThread {
                if (!isTrustedCaptureOrigin()) return@runOnUiThread
                openSafeExternalHttpsUrl(target)
            }
        }

        @JavascriptInterface
        fun openHishabDesk() {
            runOnUiThread {
                if (!isTrustedCaptureOrigin()) return@runOnUiThread
                openHishabDeskInApp()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        rootContainer = FrameLayout(this).apply {
            setBackgroundColor(0xFF06112C.toInt())
        }
        webView = WebView(this)
        webView.setBackgroundColor(0xFF06112C.toInt())
        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(rootContainer)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            setSupportZoom(false)
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = true
            loadWithOverviewMode = true
            useWideViewPort = true
            userAgentString = buildAuthCompatibleUserAgent(userAgentString)
        }

        webView.addJavascriptInterface(AndroidScreenCaptureBridge(), "AndroidScreenCapture")
        webView.addJavascriptInterface(AndroidAppBridge(), "AndroidAppBridge")

        ScreenCaptureService.onCaptureStarted = {
            dispatchCaptureEvent("started", "")
        }
        ScreenCaptureService.onCaptureStopped = {
            frameDispatchInFlight.set(false)
            dispatchCaptureEvent("stopped", "")
        }
        ScreenCaptureService.onCaptureError = { msg ->
            frameDispatchInFlight.set(false)
            dispatchCaptureEvent("error", msg)
        }
        ScreenCaptureService.onFrameReady = { base64Jpeg, width, height ->
            dispatchCaptureFrame(base64Jpeg, width, height)
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase().orEmpty()
                if (scheme == "alaminacademy" && uri.host?.lowercase() == "auth") {
                    return parseAuthDeepLink(uri)
                }
                if (scheme == "http" || scheme == "https") {
                    val host = uri.host.orEmpty()
                    if (isInternalOrAuthHost(host)) {
                        return false
                    }
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    true
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pageReadyForBridge = true
                val pending = pendingAuthPayload
                if (pending != null && isTrustedCaptureOrigin()) {
                    pendingAuthPayload = null
                    dispatchGoogleAuthEvent(pending.first, pending.second, pending.third, "")
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true) {
                    val offlineHtml = """
                        <!doctype html>
                        <html lang="bn">
                        <head>
                          <meta name="viewport" content="width=device-width,initial-scale=1"/>
                          <style>
                            body{margin:0;font-family:sans-serif;background:#0B1F4D;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;box-sizing:border-box}
                            .box{background:#fff;color:#0f172a;padding:24px;border-radius:12px;max-width:360px;width:100%;text-align:center}
                            h2{margin:0 0 8px;color:#0B1F4D;font-size:18px}
                            p{margin:0 0 18px;font-size:13px;line-height:1.6;color:#334155}
                            a{display:inline-block;background:#0B1F4D;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:700;font-size:13px}
                          </style>
                        </head>
                        <body>
                          <div class="box">
                            <h2>ইন্টারনেট সংযোগ পাওয়া যায়নি</h2>
                            <p>Al Amin Hardware Academy চালু করতে ওয়াইফাই বা মোবাইল ডাটা চালু করে আবার চেষ্টা করুন।</p>
                            <a href="$appUrl">আবার চেষ্টা করুন</a>
                          </div>
                        </body>
                        </html>
                    """.trimIndent()
                    view?.loadDataWithBaseURL(null, offlineHtml, "text/html", "UTF-8", null)
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                return try {
                    val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                val req = request ?: return
                val needed = mutableListOf<String>()
                req.resources.forEach { res ->
                    if (res == PermissionRequest.RESOURCE_VIDEO_CAPTURE &&
                        !hasPermission(Manifest.permission.CAMERA)
                    ) {
                        needed.add(Manifest.permission.CAMERA)
                    }
                    if (res == PermissionRequest.RESOURCE_AUDIO_CAPTURE &&
                        !hasPermission(Manifest.permission.RECORD_AUDIO)
                    ) {
                        needed.add(Manifest.permission.RECORD_AUDIO)
                    }
                }
                if (needed.isEmpty()) {
                    runOnUiThread { req.grant(req.resources) }
                } else {
                    pendingWebPermissionRequest = req
                    runtimePermissionLauncher.launch(needed.toTypedArray())
                }
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                return showInAppAuthPopup(resultMsg, showChromeButton = true)
            }

            override fun onCloseWindow(window: WebView?) {
                runOnUiThread { closePopupWebView() }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val activePopup = popupWebView
                val activeDesk = hishabDeskWebView
                if (activePopup != null) {
                    if (activePopup.canGoBack()) {
                        activePopup.goBack()
                    } else {
                        closePopupWebView()
                    }
                } else if (activeDesk != null) {
                    if (activeDesk.canGoBack()) {
                        activeDesk.goBack()
                    } else {
                        closeHishabDeskView()
                    }
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        parseAuthDeepLink(intent?.data)

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(appUrl)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        parseAuthDeepLink(intent.data)
    }

    override fun onPause() {
        super.onPause()
        if (ScreenCaptureService.isRunning && ::webView.isInitialized && !isDestroyed) {
            try {
                webView.resumeTimers()
            } catch (_: Exception) {
                // Ignore timer resume error
            }
        }
        try {
            CookieManager.getInstance().flush()
        } catch (_: Exception) {
            // Ignore flush error
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        ScreenCaptureService.onCaptureStarted = null
        ScreenCaptureService.onCaptureStopped = null
        ScreenCaptureService.onCaptureError = null
        ScreenCaptureService.onFrameReady = null
        if (isFinishing && ScreenCaptureService.isRunning) {
            stopScreenCaptureService()
        }
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        pendingWebPermissionRequest?.deny()
        pendingWebPermissionRequest = null
        closePopupWebView()
        closeHishabDeskView()
        webView.destroy()
        super.onDestroy()
    }
}
