package com.alaminhardwareacademy.app

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.Base64
import android.util.DisplayMetrics
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import java.io.ByteArrayOutputStream
import java.util.concurrent.atomic.AtomicBoolean

class ScreenCaptureService : Service() {

    companion object {
        const val ACTION_START = "com.alaminhardwareacademy.app.action.START_CAPTURE"
        const val ACTION_STOP = "com.alaminhardwareacademy.app.action.STOP_CAPTURE"
        const val EXTRA_RESULT_CODE = "extra_result_code"
        const val EXTRA_RESULT_DATA = "extra_result_data"

        private const val CHANNEL_ID = "remote_desk_capture"
        private const val NOTIFICATION_ID = 4101
        private const val MAX_DIMENSION = 720
        private const val MIN_FRAME_INTERVAL_MS = 110L
        private const val JPEG_QUALITY = 55

        @Volatile
        var isRunning: Boolean = false
            private set

        @Volatile
        var onFrameReady: ((base64Jpeg: String, width: Int, height: Int) -> Unit)? = null

        @Volatile
        var onCaptureStarted: (() -> Unit)? = null

        @Volatile
        var onCaptureStopped: (() -> Unit)? = null

        @Volatile
        var onCaptureError: ((message: String) -> Unit)? = null
    }

    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var captureThread: HandlerThread? = null
    private var captureHandler: Handler? = null

    private var rawBitmap: Bitmap? = null
    private var scaledBitmap: Bitmap? = null
    private val bitmapLock = Any()
    private val outputStream = ByteArrayOutputStream(64 * 1024)
    private val stopping = AtomicBoolean(false)
    private var lastFrameTimeMs = 0L
    private var captureWidth = 0
    private var captureHeight = 0

    private val projectionCallback = object : MediaProjection.Callback() {
        override fun onStop() {
            stopCaptureAndSelf()
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopCaptureAndSelf()
                return START_NOT_STICKY
            }
            ACTION_START -> {
                stopping.set(false)
                val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
                val resultData: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(EXTRA_RESULT_DATA)
                }

                if (resultCode != Activity.RESULT_OK || resultData == null) {
                    onCaptureError?.invoke("স্ক্রিন শেয়ারের অনুমতি পাওয়া যায়নি।")
                    stopSelf()
                    return START_NOT_STICKY
                }

                startForegroundCompat()
                startProjection(resultCode, resultData)
            }
            else -> {
                if (!isRunning) stopSelf()
            }
        }
        return START_NOT_STICKY
    }

    private fun startForegroundCompat() {
        ensureNotificationChannel()
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val existing = manager.getNotificationChannel(CHANNEL_ID)
            if (existing == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "রিমোট ডেস্ক স্ক্রিন শেয়ার",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "স্ক্রিন শেয়ার চালু থাকাকালীন এই নোটিফিকেশন দেখা যায়।"
                    setShowBadge(false)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPending = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, ScreenCaptureService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this,
            1,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("Al Amin Remote Desk")
            .setContentText("স্ক্রিন শেয়ার চালু আছে — বন্ধ করতে ট্যাপ করুন")
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(openPending)
            .addAction(0, "বন্ধ করুন", stopPending)
            .build()
    }

    private fun getScreenDimensions(): Triple<Int, Int, Int> {
        val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val densityDpi = resources.displayMetrics.densityDpi
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val bounds = wm.currentWindowMetrics.bounds
            Triple(bounds.width().coerceAtLeast(320), bounds.height().coerceAtLeast(320), densityDpi)
        } else {
            val metrics = DisplayMetrics()
            @Suppress("DEPRECATION")
            wm.defaultDisplay.getRealMetrics(metrics)
            Triple(metrics.widthPixels.coerceAtLeast(320), metrics.heightPixels.coerceAtLeast(320), metrics.densityDpi)
        }
    }

    private fun computeScaledSize(rawWidth: Int, rawHeight: Int): Pair<Int, Int> {
        val maxSide = maxOf(rawWidth, rawHeight)
        if (maxSide <= MAX_DIMENSION) {
            val w = if (rawWidth % 2 == 0) rawWidth else rawWidth - 1
            val h = if (rawHeight % 2 == 0) rawHeight else rawHeight - 1
            return Pair(w.coerceAtLeast(2), h.coerceAtLeast(2))
        }
        val scale = MAX_DIMENSION.toFloat() / maxSide.toFloat()
        var w = (rawWidth * scale).toInt()
        var h = (rawHeight * scale).toInt()
        if (w % 2 != 0) w -= 1
        if (h % 2 != 0) h -= 1
        return Pair(w.coerceAtLeast(2), h.coerceAtLeast(2))
    }

    private fun startProjection(resultCode: Int, resultData: Intent) {
        try {
            releaseResources()

            val projectionManager =
                getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            val projection = projectionManager.getMediaProjection(resultCode, resultData)
            if (projection == null) {
                onCaptureError?.invoke("MediaProjection শুরু করা যায়নি।")
                stopCaptureAndSelf()
                return
            }

            val thread = HandlerThread("ScreenCaptureThread").apply { start() }
            val handler = Handler(thread.looper)
            captureThread = thread
            captureHandler = handler

            projection.registerCallback(projectionCallback, handler)
            mediaProjection = projection

            val (screenW, screenH, densityDpi) = getScreenDimensions()
            val (targetW, targetH) = computeScaledSize(screenW, screenH)
            captureWidth = targetW
            captureHeight = targetH

            val reader = ImageReader.newInstance(
                captureWidth,
                captureHeight,
                PixelFormat.RGBA_8888,
                2
            )
            imageReader = reader

            reader.setOnImageAvailableListener({ r ->
                handleIncomingImage(r)
            }, handler)

            virtualDisplay = projection.createVirtualDisplay(
                "AlAminRemoteDeskDisplay",
                captureWidth,
                captureHeight,
                densityDpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                reader.surface,
                null,
                handler
            )

            isRunning = true
            lastFrameTimeMs = 0L
            onCaptureStarted?.invoke()
        } catch (e: Exception) {
            onCaptureError?.invoke("স্ক্রিন ক্যাপচার শুরু করতে সমস্যা: ${e.message ?: "অজানা ত্রুটি"}")
            stopCaptureAndSelf()
        }
    }

    private fun handleIncomingImage(reader: ImageReader) {
        val image = try {
            reader.acquireLatestImage()
        } catch (_: Exception) {
            null
        } ?: return

        try {
            val now = System.currentTimeMillis()
            if (now - lastFrameTimeMs < MIN_FRAME_INTERVAL_MS || stopping.get()) {
                return
            }
            val planes = image.planes
            if (planes.isEmpty()) return

            val plane = planes[0]
            val buffer = plane.buffer
            val pixelStride = plane.pixelStride
            val rowStride = plane.rowStride
            val rowPadding = rowStride - pixelStride * image.width
            val paddedWidth = image.width + if (pixelStride > 0) rowPadding / pixelStride else 0

            val base64 = synchronized(bitmapLock) {
                if (stopping.get()) return
                val workingBitmap = if (
                    rawBitmap == null ||
                    rawBitmap!!.isRecycled ||
                    rawBitmap!!.width != paddedWidth ||
                    rawBitmap!!.height != image.height
                ) {
                    rawBitmap?.recycle()
                    Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888).also {
                        rawBitmap = it
                    }
                } else {
                    rawBitmap!!
                }

                buffer.rewind()
                workingBitmap.copyPixelsFromBuffer(buffer)

                val exportBitmap: Bitmap = if (paddedWidth != image.width) {
                    val cropped = scaledBitmap
                    if (
                        cropped == null ||
                        cropped.isRecycled ||
                        cropped.width != image.width ||
                        cropped.height != image.height
                    ) {
                        cropped?.recycle()
                        Bitmap.createBitmap(workingBitmap, 0, 0, image.width, image.height).also {
                            scaledBitmap = it
                        }
                    } else {
                        val canvas = android.graphics.Canvas(cropped)
                        canvas.drawBitmap(workingBitmap, 0f, 0f, null)
                        cropped
                    }
                } else {
                    workingBitmap
                }

                outputStream.reset()
                exportBitmap.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, outputStream)
                Base64.encodeToString(outputStream.toByteArray(), Base64.NO_WRAP)
            }

            lastFrameTimeMs = now
            onFrameReady?.invoke(base64, image.width, image.height)
        } catch (_: Exception) {
            // Skip malformed frame safely
        } finally {
            try {
                image.close()
            } catch (_: Exception) {
                // Ignore close error
            }
        }
    }

    private fun releaseResources() {
        try {
            imageReader?.setOnImageAvailableListener(null, null)
        } catch (_: Exception) {
        }
        try {
            virtualDisplay?.release()
        } catch (_: Exception) {
        }
        virtualDisplay = null

        try {
            imageReader?.close()
        } catch (_: Exception) {
        }
        imageReader = null

        try {
            mediaProjection?.unregisterCallback(projectionCallback)
            mediaProjection?.stop()
        } catch (_: Exception) {
        }
        mediaProjection = null

        try {
            captureThread?.quitSafely()
        } catch (_: Exception) {
        }
        captureThread = null
        captureHandler = null

        synchronized(bitmapLock) {
            rawBitmap?.recycle()
            rawBitmap = null
            scaledBitmap?.recycle()
            scaledBitmap = null
        }
    }

    private fun stopCaptureAndSelf() {
        if (!stopping.compareAndSet(false, true)) return
        val wasRunning = isRunning
        isRunning = false
        releaseResources()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE)
            } else {
                @Suppress("DEPRECATION")
                stopForeground(true)
            }
        } catch (_: Exception) {
        }
        if (wasRunning) {
            onCaptureStopped?.invoke()
        }
        stopSelf()
    }

    override fun onDestroy() {
        stopCaptureAndSelf()
        super.onDestroy()
    }
}
