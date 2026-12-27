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
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicBoolean

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private var popupWebView: WebView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private val appUrl: String = BuildConfig.ACADEMY_APP_URL
    private val appHost: String = Uri.parse(appUrl).host?.lowercase().orEmpty()
    private val frameDispatchInFlight = AtomicBoolean(false)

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
            h == "accounts.google.com" ||
            h == "accounts.youtube.com" ||
            h.endsWith(".google.com") ||
            h.endsWith(".googleapis.com") ||
            h.endsWith(".googleusercontent.com") ||
            h.endsWith(".gstatic.com") ||
            h.endsWith(".firebaseapp.com") ||
            h.endsWith(".web.app") ||
            h.endsWith(".run.app") ||
            h.endsWith(".pages.dev")
    }

    private fun buildAuthCompatibleUserAgent(baseUa: String): String {
        val cleaned = baseUa
            .replace("; wv", "")
            .replace(Regex("\\s+Version/\\d+(?:\\.\\d+)*"), "")
            .trim()
        return "$cleaned AlAminAcademyAndroid/${BuildConfig.VERSION_NAME}"
    }

    private fun closePopupWebView() {
        val popup = popupWebView ?: return
        popupWebView = null
        try {
            rootContainer.removeView(popup)
            popup.stopLoading()
            popup.loadUrl("about:blank")
            popup.destroy()
        } catch (_: Exception) {
            // Ignore cleanup error
        }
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
            @SuppressLint("SetJavaScriptEnabled")
            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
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
                        userAgentString = buildAuthCompatibleUserAgent(userAgentString)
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
                    }
                    webChromeClient = object : WebChromeClient() {
                        override fun onCloseWindow(window: WebView?) {
                            runOnUiThread { closePopupWebView() }
                        }
                    }
                }

                CookieManager.getInstance().setAcceptThirdPartyCookies(newPopup, true)
                popupWebView = newPopup
                rootContainer.addView(
                    newPopup,
                    FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                )
                transport.webView = newPopup
                resultMsg.sendToTarget()
                return true
            }

            override fun onCloseWindow(window: WebView?) {
                runOnUiThread { closePopupWebView() }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val activePopup = popupWebView
                if (activePopup != null) {
                    if (activePopup.canGoBack()) {
                        activePopup.goBack()
                    } else {
                        closePopupWebView()
                    }
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(appUrl)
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
        webView.destroy()
        super.onDestroy()
    }
}
