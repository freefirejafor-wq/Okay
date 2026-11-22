package com.cinepulse.app.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Request
import java.net.URLEncoder

/**
 * Optional Unified API v1 client for Android APKs connecting to a hosted CinePulse API server.
 * Streams video directly from CDN URLs returned by /api/v1/stream (0% video bandwidth load on server).
 */
class CinePulseApiClient(
    private val baseUrl: String,
    private val apiKey: String,
    private val appPackage: String
) {
    private val cleanBase = baseUrl.trim().trimEnd('/')

    fun isConfigured(): Boolean = cleanBase.startsWith("http") && apiKey.isNotBlank()

    private suspend fun getJson(pathWithQuery: String): String? = withContext(Dispatchers.IO) {
        if (!isConfigured()) return@withContext null
        runCatching {
            val req = Request.Builder()
                .url("$cleanBase$pathWithQuery")
                .header("Accept", "application/json")
                .header("x-api-key", apiKey.trim())
                .header("X-App-Package", appPackage)
                .build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) res.body?.string() else null
            }
        }.getOrNull()
    }

    suspend fun getStatus(): String? = getJson("/api/v1/status")
    suspend fun getHome(source: String = "all"): String? = getJson("/api/v1/home?source=${URLEncoder.encode(source, "UTF-8")}")
    suspend fun getCatalog(category: String = "/", page: Int = 1, source: String = "all"): String? =
        getJson("/api/v1/catalog?category=${URLEncoder.encode(category, "UTF-8")}&page=$page&source=$source")
    suspend fun search(query: String, page: Int = 1, source: String = "all"): String? =
        getJson("/api/v1/search?q=${URLEncoder.encode(query, "UTF-8")}&page=$page&source=$source")
    suspend fun getPlatformPlaylist(platform: String = "Netflix", page: Int = 1): String? =
        getJson("/api/v1/platform?platform=${URLEncoder.encode(platform, "UTF-8")}&page=$page&perPage=6")
    suspend fun getDetails(path: String): String? =
        getJson("/api/v1/details?path=${URLEncoder.encode(path, "UTF-8")}")
    suspend fun getStream(subjectId: String, detailPath: String, se: Int = 0, ep: Int = 0): String? =
        getJson("/api/v1/stream?subjectId=${URLEncoder.encode(subjectId, "UTF-8")}&detailPath=${URLEncoder.encode(detailPath, "UTF-8")}&se=$se&ep=$ep")
    suspend fun getSportsMatches(): String? = getJson("/api/v1/sports/matches")
    suspend fun getUpdates24h(): String? = getJson("/api/v1/updates-24h")
}
