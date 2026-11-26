package org.sakina.app

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.net.Uri
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream

/**
 * Experimental container only. The web application remains the source of UI and behavior.
 * No JavaScript bridge is exposed to the page.
 */
class MainActivity : Activity() {
    private lateinit var webView: WebView

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .setDomain(APP_ASSET_HOST)
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true // Required by the existing React application.
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.allowFileAccessFromFileURLs = false
            settings.allowUniversalAccessFromFileURLs = false
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    val uri = request.url
                    if (uri.scheme != "https") return notFound()

                    if (uri.host != APP_ASSET_HOST) {
                        // Only the exact HTTPS hosts observed in this app's packaged
                        // resources are permitted. Do not allow arbitrary remote origins.
                        val trustedRemoteResource =
                            !request.isForMainFrame &&
                            request.method == "GET" &&
                            (uri.port == -1 || uri.port == 443) &&
                            uri.host in TRUSTED_REMOTE_RESOURCE_HOSTS
                        return if (trustedRemoteResource) null else notFound()
                    }

                    assetLoader.shouldInterceptRequest(uri)?.let { return it }

                    // Only extensionless client routes may fall back to the SPA shell.
                    // Missing files and server/API endpoints must never receive HTML.
                    if (request.method == "GET" && isClientRoute(uri.path.orEmpty())) {
                        return assetLoader.shouldInterceptRequest(
                            Uri.parse("$APP_ASSET_ORIGIN/_shell.html")
                        )
                    }
                    return notFound()
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    // Keep top-level navigation inside the packaged app origin.
                    // External links are blocked rather than silently opening in-app.
                    return uri.scheme != "https" || uri.host != APP_ASSET_HOST
                }
            }
        }

        setContentView(webView)
        if (savedInstanceState == null) {
            webView.loadUrl("$APP_ASSET_ORIGIN/")
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Android API; retained for broad device compatibility")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    private fun isClientRoute(path: String): Boolean {
        if (path == "/") return true
        if (path.isBlank() || path.substringAfterLast('/').contains('.')) return false
        val reserved = listOf("/api/", "/_server/", "/_serverFn", "/__")
        return reserved.none { path.startsWith(it) }
    }

    private fun notFound() = WebResourceResponse(
        "text/plain",
        "UTF-8",
        404,
        "Not Found",
        mapOf("Cache-Control" to "no-store"),
        ByteArrayInputStream("Not Found".toByteArray())
    )

    companion object {
        private const val APP_ASSET_HOST = "appassets.androidplatform.net"
        private const val APP_ASSET_ORIGIN = "https://$APP_ASSET_HOST"
        private val TRUSTED_REMOTE_RESOURCE_HOSTS = setOf(
            "fonts.googleapis.com",
            "fonts.gstatic.com",
            "cdn.mp3quran.net"
        )
    }
}
