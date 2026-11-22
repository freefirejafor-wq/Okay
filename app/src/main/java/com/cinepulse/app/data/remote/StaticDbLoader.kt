package com.cinepulse.app.data.remote

import android.content.Context
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.CastMember
import com.cinepulse.app.model.DirectDownloadButton
import com.cinepulse.app.model.EpisodeItem
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.MovieDetailData
import com.cinepulse.app.model.StreamSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.ConnectionPool
import okhttp3.OkHttpClient
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

object NetworkProviders {
    val okHttpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectionPool(ConnectionPool(12, 5, TimeUnit.MINUTES))
            .connectTimeout(7, TimeUnit.SECONDS)
            .readTimeout(10, TimeUnit.SECONDS)
            .writeTimeout(10, TimeUnit.SECONDS)
            .followRedirects(true)
            .followSslRedirects(true)
            .retryOnConnectionFailure(true)
            .build()
    }

    val json: Json by lazy {
        Json {
            ignoreUnknownKeys = true
            isLenient = true
            coerceInputValues = true
        }
    }

    const val USER_AGENT =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36"
}

class StaticDbLoader(private val context: Context) {
    private val loadMutex = Mutex()
    @Volatile
    private var loaded = false

    private val catalogsMap = ConcurrentHashMap<String, List<MovieCardItem>>()
    private val detailsMap = ConcurrentHashMap<String, MovieDetailData>()
    private val titleIndex = ConcurrentHashMap<String, MovieDetailData>()

    suspend fun ensureLoaded() {
        if (loaded) return
        loadMutex.withLock {
            if (loaded) return
            withContext(Dispatchers.IO) {
                runCatching {
                    val raw = context.assets.open("static-db.json").bufferedReader().use { it.readText() }
                    val root = NetworkProviders.json.parseToJsonElement(raw).jsonObject
                    val catalogsObj = root["catalogs"]?.jsonObject
                    if (catalogsObj != null) {
                        for ((k, v) in catalogsObj) {
                            val arr = runCatching { v.jsonArray }.getOrNull() ?: continue
                            val cards = arr.mapNotNull { el ->
                                parseCardFromJson(el as? JsonObject)
                            }
                            if (cards.isNotEmpty()) {
                                catalogsMap[k] = cards
                            }
                        }
                    }
                    val detailsObj = root["details"]?.jsonObject
                    if (detailsObj != null) {
                        for ((k, v) in detailsObj) {
                            val obj = v as? JsonObject ?: continue
                            val det = parseDetailFromJson(k, obj)
                            if (det != null) {
                                detailsMap[k] = det
                                val titleKey = CinemaUtils.getCanonicalTitleKey(det.title)
                                if (titleKey.isNotEmpty()) {
                                    titleIndex.putIfAbsent(titleKey, det)
                                }
                            }
                        }
                    }
                }
                loaded = true
            }
        }
    }

    suspend fun getCatalog(pathKey: String): List<MovieCardItem>? {
        ensureLoaded()
        return catalogsMap[pathKey]
    }

    suspend fun getAllCatalogItems(): List<MovieCardItem> {
        ensureLoaded()
        return catalogsMap.values.flatten()
    }

    suspend fun findDetail(path: String, title: String): MovieDetailData? {
        ensureLoaded()
        detailsMap[path]?.let { return it }
        if (title.isNotBlank()) {
            val key = CinemaUtils.getCanonicalTitleKey(title)
            if (key.isNotEmpty()) titleIndex[key]?.let { return it }
        }
        return null
    }

    private fun parseCardFromJson(obj: JsonObject?): MovieCardItem? {
        if (obj == null) return null
        val path = obj["path"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
        val title = obj["title"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
        if (path.isEmpty() || title.isEmpty()) return null
        return MovieCardItem(
            id = obj["id"]?.jsonPrimitive?.contentOrNull ?: path,
            title = title,
            url = obj["url"]?.jsonPrimitive?.contentOrNull ?: path,
            path = path,
            poster = obj["poster"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            previewImage = obj["previewImage"]?.jsonPrimitive?.contentOrNull,
            description = obj["description"]?.jsonPrimitive?.contentOrNull,
            country = obj["country"]?.jsonPrimitive?.contentOrNull,
            sportGenre = obj["sportGenre"]?.jsonPrimitive?.contentOrNull,
            quality = obj["quality"]?.jsonPrimitive?.contentOrNull ?: "HD",
            views = obj["views"]?.jsonPrimitive?.contentOrNull ?: "2.4K",
            language = obj["language"]?.jsonPrimitive?.contentOrNull ?: "MULTI",
            typeBadge = obj["typeBadge"]?.jsonPrimitive?.contentOrNull ?: "MOVIE",
            timeAgo = obj["timeAgo"]?.jsonPrimitive?.contentOrNull ?: "Recently added",
            episodePill = obj["episodePill"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            isPinned = obj["isPinned"]?.jsonPrimitive?.booleanOrNull ?: false,
            isAdult = obj["isAdult"]?.jsonPrimitive?.booleanOrNull ?: false,
            rating = obj["rating"]?.jsonPrimitive?.contentOrNull,
            sourceSite = if (path.startsWith("/mb/")) "MOVIEBOX" else "MOVIELINKBD"
        )
    }

    private fun parseDetailFromJson(path: String, obj: JsonObject): MovieDetailData? {
        val title = obj["title"]?.jsonPrimitive?.contentOrNull ?: return null
        val episodes = (obj["episodes"] as? JsonArray)?.mapIndexedNotNull { idx, epEl ->
            val epObj = epEl as? JsonObject ?: return@mapIndexedNotNull null
            val sources = (epObj["sources"] as? JsonArray)?.mapNotNull { sEl ->
                val sObj = sEl as? JsonObject ?: return@mapNotNull null
                val url = sObj["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val dl = sObj["downloadUrl"]?.jsonPrimitive?.contentOrNull ?: url
                if (url.isBlank() && dl.isBlank()) return@mapNotNull null
                StreamSource(
                    id = sObj["id"]?.jsonPrimitive?.contentOrNull ?: "src-$idx",
                    quality = sObj["quality"]?.jsonPrimitive?.intOrNull ?: 720,
                    qualityLabel = sObj["qualityLabel"]?.jsonPrimitive?.contentOrNull ?: "720p",
                    audio = sObj["audio"]?.jsonPrimitive?.contentOrNull ?: "Multi Audio",
                    provider = sObj["provider"]?.jsonPrimitive?.contentOrNull ?: "CinePulse Cloud",
                    url = url,
                    downloadUrl = dl,
                    type = sObj["type"]?.jsonPrimitive?.contentOrNull ?: "mp4",
                    name = sObj["name"]?.jsonPrimitive?.contentOrNull ?: title
                )
            } ?: emptyList()
            EpisodeItem(
                id = epObj["id"]?.jsonPrimitive?.contentOrNull ?: "ep-$idx",
                label = epObj["label"]?.jsonPrimitive?.contentOrNull ?: "Full Movie",
                number = epObj["number"]?.jsonPrimitive?.intOrNull,
                season = epObj["season"]?.jsonPrimitive?.intOrNull,
                kind = epObj["kind"]?.jsonPrimitive?.contentOrNull ?: "movie",
                sources = sources
            )
        } ?: emptyList()

        val downloadButtons = (obj["downloadButtons"] as? JsonArray)?.mapNotNull { bEl ->
            val bObj = bEl as? JsonObject ?: return@mapNotNull null
            val url = bObj["url"]?.jsonPrimitive?.contentOrNull ?: return@mapNotNull null
            DirectDownloadButton(
                label = bObj["label"]?.jsonPrimitive?.contentOrNull ?: "Download",
                url = url,
                quality = bObj["quality"]?.jsonPrimitive?.contentOrNull ?: "HD",
                size = bObj["size"]?.jsonPrimitive?.contentOrNull.orEmpty()
            )
        } ?: emptyList()

        val cast = (obj["cast"] as? JsonArray)?.mapNotNull { cEl ->
            val cObj = cEl as? JsonObject ?: return@mapNotNull null
            val name = cObj["name"]?.jsonPrimitive?.contentOrNull ?: return@mapNotNull null
            CastMember(
                name = name,
                role = cObj["role"]?.jsonPrimitive?.contentOrNull ?: "Cast",
                photo = cObj["photo"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                url = cObj["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
            )
        } ?: emptyList()

        return MovieDetailData(
            title = CinemaUtils.sanitizeBrandText(title),
            url = obj["url"]?.jsonPrimitive?.contentOrNull ?: path,
            poster = obj["poster"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            qualityNote = CinemaUtils.sanitizeBrandText(obj["qualityNote"]?.jsonPrimitive?.contentOrNull ?: "1080p Full HD"),
            typeBadge = obj["typeBadge"]?.jsonPrimitive?.contentOrNull ?: "MOVIE",
            language = obj["language"]?.jsonPrimitive?.contentOrNull ?: "Multi Audio",
            quality = obj["quality"]?.jsonPrimitive?.contentOrNull ?: "WEB-DL",
            genre = obj["genre"]?.jsonPrimitive?.contentOrNull ?: "Cinema",
            resolution = obj["resolution"]?.jsonPrimitive?.contentOrNull ?: "1080p | 720p | 480p",
            releaseDate = obj["releaseDate"]?.jsonPrimitive?.contentOrNull ?: "2026",
            storyline = CinemaUtils.sanitizeBrandText(obj["storyline"]?.jsonPrimitive?.contentOrNull.orEmpty()),
            youtubeTrailerId = obj["youtubeTrailerId"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            episodes = episodes,
            downloadButtons = downloadButtons,
            cast = cast
        )
    }
}
