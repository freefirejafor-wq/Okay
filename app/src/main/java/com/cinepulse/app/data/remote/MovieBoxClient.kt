package com.cinepulse.app.data.remote

import com.cinepulse.app.data.CategoriesData
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.AvailableSubtitleTrack
import com.cinepulse.app.model.CastMember
import com.cinepulse.app.model.CommunityScore
import com.cinepulse.app.model.DirectDownloadButton
import com.cinepulse.app.model.EpisodeItem
import com.cinepulse.app.model.MovieBoxHomePayload
import com.cinepulse.app.model.MovieBoxHomeShelf
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.MovieDetailData
import com.cinepulse.app.model.MovieDubOption
import com.cinepulse.app.model.NodeHealthResult
import com.cinepulse.app.model.StreamSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.net.URLEncoder
import java.security.MessageDigest

class MovieBoxClient {
    companion object {
        const val BASE_URL = "https://h5-api.aoneroom.com"
        const val WEB_REFERER = "https://moviebox01.com/"
        const val PLAYBACK_REFERER = "https://movie-box.co/"
        const val SPORTS_BASE_URL = "https://h5-sport-api.aoneroom.com"
        private const val CLIENT_INFO = """{"timezone":"Asia/Dhaka"}"""
    }

    private val tokenMutex = Mutex()
    @Volatile
    private var cachedToken: String = ""
    @Volatile
    private var cachedCookie: String = ""
    @Volatile
    private var tokenExpireMs: Long = 0L

    private fun generateClientToken(): String {
        val ts = System.currentTimeMillis() / 1000L
        val rev = ts.toString().reversed()
        val digest = MessageDigest.getInstance("MD5").digest(rev.toByteArray(Charsets.UTF_8))
        val hex = digest.joinToString("") { "%02x".format(it) }
        return "$ts,$hex"
    }

    private suspend fun getBearerToken(): String {
        val now = System.currentTimeMillis()
        if (cachedToken.isNotBlank() && tokenExpireMs > now) return cachedToken
        return tokenMutex.withLock {
            val recheckNow = System.currentTimeMillis()
            if (cachedToken.isNotBlank() && tokenExpireMs > recheckNow) return@withLock cachedToken
            withContext(Dispatchers.IO) {
                runCatching {
                    val req = Request.Builder()
                        .url("$BASE_URL/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox")
                        .header("User-Agent", NetworkProviders.USER_AGENT)
                        .header("Accept", "application/json")
                        .header("Referer", WEB_REFERER)
                        .header("X-Client-Info", CLIENT_INFO)
                        .header("X-Client-Token", generateClientToken())
                        .header("X-Vip-Restrict", "0")
                        .header("X-No-High-Risk-Restrict", "1")
                        .header("X-Request-Lang", "en")
                        .build()
                    NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                        val setCookies = res.headers("Set-Cookie").map { it.substringBefore(";") }
                        if (setCookies.isNotEmpty()) {
                            cachedCookie = setCookies.joinToString("; ")
                        }
                        val cookieTok = setCookies.firstOrNull { it.startsWith("token=") }?.removePrefix("token=").orEmpty()
                        val xUser = res.header("x-user") ?: res.header("x-user-info")
                        val headerTok = if (!xUser.isNullOrBlank()) {
                            runCatching {
                                NetworkProviders.json.parseToJsonElement(xUser).jsonObject["token"]?.jsonPrimitive?.contentOrNull.orEmpty()
                            }.getOrDefault("")
                        } else ""
                        val resolved = headerTok.ifBlank { cookieTok }
                        if (resolved.isNotBlank()) {
                            cachedToken = resolved
                            tokenExpireMs = System.currentTimeMillis() + 90 * 60_000L
                        }
                    }
                }
            }
            cachedToken
        }
    }

    private suspend fun buildBffRequest(
        url: String,
        referer: String = WEB_REFERER,
        postJson: String? = null,
        includeClientToken: Boolean = postJson == null
    ): Request {
        val token = getBearerToken()
        val builder = Request.Builder()
            .url(url)
            .header("User-Agent", NetworkProviders.USER_AGENT)
            .header("Accept", "application/json")
            .header("Referer", referer)
            .header("X-Client-Info", CLIENT_INFO)
            .header("X-Vip-Restrict", "0")
            .header("X-No-High-Risk-Restrict", "1")
            .header("X-Request-Lang", "en")
        if (includeClientToken) {
            builder.header("X-Client-Token", generateClientToken())
        }
        if (token.isNotBlank()) {
            builder.header("Authorization", "Bearer $token")
            builder.header("x-token", token)
        }
        if (cachedCookie.isNotBlank()) {
            builder.header("Cookie", cachedCookie)
        }
        if (postJson != null) {
            builder.post(postJson.toRequestBody("application/json; charset=utf-8".toMediaType()))
        }
        return builder.build()
    }

    suspend fun fetchHomePayload(): MovieBoxHomePayload? = withContext(Dispatchers.IO) {
        runCatching {
            val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/home?host=movie-box.co")
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use null
                val body = res.body?.string().orEmpty()
                val root = NetworkProviders.json.parseToJsonElement(body).jsonObject
                val ops = root["data"]?.jsonObject?.get("operatingList")?.jsonArray ?: return@use null

                val banners = ArrayList<MovieCardItem>()
                val shelves = ArrayList<MovieBoxHomeShelf>()

                for ((idx, opEl) in ops.withIndex()) {
                    val op = opEl as? JsonObject ?: continue
                    val type = op["type"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    val title = op["title"]?.jsonPrimitive?.contentOrNull.orEmpty()

                    if (type == "BANNER") {
                        val bItems = op["banner"]?.jsonObject?.get("items")?.jsonArray
                        if (bItems != null) {
                            for (bEl in bItems) {
                                val bObj = bEl as? JsonObject ?: continue
                                val subject = bObj["subject"]?.jsonObject ?: bObj
                                mapSubjectToCard(subject)?.let { card ->
                                    val bannerImg = bObj["image"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull
                                    banners.add(if (!bannerImg.isNullOrBlank()) card.copy(previewImage = bannerImg) else card)
                                }
                            }
                        }
                    } else if (title.isNotBlank()) {
                        val subjects = op["subjects"]?.jsonArray ?: continue
                        val mapped = subjects.mapNotNull { mapSubjectToCard(it as? JsonObject) }
                        if (mapped.isNotEmpty()) {
                            shelves.add(
                                MovieBoxHomeShelf(
                                    id = "mb-shelf-$idx",
                                    title = title,
                                    bnTitle = mapShelfBnTitle(title),
                                    categoryPath = mapShelfCategoryPath(title),
                                    badge = if (title.contains("Popular", true) || title.contains("Trending", true)) "HOT" else null,
                                    items = mapped
                                )
                            )
                        }
                    }
                }

                MovieBoxHomePayload(
                    banners = CinemaUtils.deduplicateMovieCards(banners).take(14),
                    quickCategories = CategoriesData.DEFAULT_QUICK_CATEGORIES,
                    sections = shelves.take(16)
                )
            }
        }.getOrNull()
    }

    suspend fun search(query: String, page: Int = 1, perPage: Int = 36): List<MovieCardItem> =
        withContext(Dispatchers.IO) {
            val q = query.trim()
            if (q.isEmpty()) return@withContext emptyList()
            runCatching {
                val payload = buildJsonObject {
                    put("keyword", q)
                    put("page", page)
                    put("perPage", perPage)
                    put("subjectType", 0)
                }.toString()
                val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/subject/search", postJson = payload)
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val body = res.body?.string().orEmpty()
                    val root = NetworkProviders.json.parseToJsonElement(body).jsonObject
                    val rawItems = root["data"]?.jsonObject?.get("items")?.jsonArray ?: return@use emptyList()
                    rawItems.mapNotNull { mapSubjectToCard(it as? JsonObject) }
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchCategoryCatalog(categoryPath: String, page: Int): List<MovieCardItem> {
        val keyword = mapCategoryPathToSearchKeyword(categoryPath) ?: return emptyList()
        return search(keyword, page = page, perPage = 28)
    }

    suspend fun fetchDetail(rawPath: String): MovieDetailData? = withContext(Dispatchers.IO) {
        if (!rawPath.startsWith("/mb/")) return@withContext null
        val parts = rawPath.removePrefix("/mb/").split("/").filter { it.isNotBlank() }
        val subjectId = parts.getOrNull(0) ?: return@withContext null
        val exactSlug = parts.getOrNull(1) ?: "movie"

        runCatching {
            val slugGuess = CinemaUtils.extractBaseSeriesTitle(
                exactSlug.replace(Regex("-[a-zA-Z0-9]{8,}$"), "").replace("-", " ")
            ).replace(Regex("""\b(19|20)\d{2}\b"""), "").trim()

            coroutineScope {
                val detDeferred = async {
                    val req = buildBffRequest(
                        "$BASE_URL/wefeed-h5api-bff/detail?detailPath=${URLEncoder.encode(exactSlug, "UTF-8")}&subjectId=${URLEncoder.encode(subjectId, "UTF-8")}",
                        referer = "$BASE_URL/movies/$exactSlug"
                    )
                    NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                        if (!res.isSuccessful) null
                        else NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    }
                }
                val dubDeferred = async {
                    if (slugGuess.length >= 2) search(slugGuess, 1, 20) else emptyList()
                }

                val detRoot = detDeferred.await() ?: return@coroutineScope null
                val dataObj = detRoot["data"]?.jsonObject ?: return@coroutineScope null
                val subject = dataObj["subject"]?.jsonObject ?: return@coroutineScope null

                val resource = dataObj["resource"]?.jsonObject
                val stars = dataObj["stars"]?.jsonArray ?: JsonArray(emptyList())
                val staffList = subject["staffList"]?.jsonArray ?: stars
                val title = subject["title"]?.jsonPrimitive?.contentOrNull?.trim() ?: "CinePulse Title"
                val detailPath = subject["detailPath"]?.jsonPrimitive?.contentOrNull?.trim() ?: exactSlug
                val poster = subject["cover"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull.orEmpty()
                val releaseDate = subject["releaseDate"]?.jsonPrimitive?.contentOrNull ?: "2026"
                val genre = subject["genre"]?.jsonPrimitive?.contentOrNull?.replace(",", ", ") ?: "Action, Drama"
                val storyline = subject["description"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val ratingVal = subject["imdbRatingValue"]?.jsonPrimitive?.contentOrNull?.toDoubleOrNull() ?: 8.4
                val subjectType = subject["subjectType"]?.jsonPrimitive?.intOrNull ?: 1

                val dubs = ArrayList<MovieDubOption>()
                val seenDubIds = HashSet<String>()
                (subject["dubs"] as? JsonArray)?.forEach { dEl ->
                    val dObj = dEl as? JsonObject ?: return@forEach
                    val dId = dObj["subjectId"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    val dLabel = dObj["lanName"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    val dSlug = dObj["detailPath"]?.jsonPrimitive?.contentOrNull ?: detailPath
                    if (dId.isNotBlank() && dLabel.isNotBlank() && seenDubIds.add(dId)) {
                        dubs.add(
                            MovieDubOption(
                                id = dId,
                                label = dLabel,
                                lanCode = dObj["lanCode"]?.jsonPrimitive?.contentOrNull.orEmpty(),
                                path = "/mb/$dId/$dSlug",
                                active = dId == subjectId
                            )
                        )
                    }
                }

                val searchSiblingCards = dubDeferred.await()
                val baseKey = CinemaUtils.extractBaseSeriesTitle(title)
                    .replace(Regex("""\b(19|20)\d{2}\b"""), "").trim().lowercase()
                for (card in searchSiblingCards) {
                    val cBase = CinemaUtils.extractBaseSeriesTitle(card.title)
                        .replace(Regex("""\b(19|20)\d{2}\b"""), "").trim().lowercase()
                    if (cBase == baseKey) {
                        val cId = card.path.removePrefix("/mb/").substringBefore("/")
                        if (cId.isNotBlank() && seenDubIds.add(cId)) {
                            dubs.add(
                                MovieDubOption(
                                    id = cId,
                                    label = card.language,
                                    path = card.path,
                                    active = cId == subjectId
                                )
                            )
                        }
                    }
                }

                val activeDub = dubs.firstOrNull { it.active }
                val language = activeDub?.label?.ifBlank { null } ?: inferTitleLanguage(title)
                if (dubs.isEmpty()) {
                    dubs.add(MovieDubOption(id = subjectId, label = language, path = rawPath, active = true))
                } else if (dubs.none { it.active }) {
                    dubs.add(0, MovieDubOption(id = subjectId, label = language, path = rawPath, active = true))
                }

                val seasonsList = resource?.get("seasons") as? JsonArray ?: JsonArray(emptyList())
                val isMovie = subjectType == 1 || seasonsList.isEmpty() ||
                    (seasonsList.size == 1 && (seasonsList[0].jsonObject["se"]?.jsonPrimitive?.intOrNull ?: 0) == 0)

                val episodes = ArrayList<EpisodeItem>()
                var resolvedFirstDownloadButtons = emptyList<DirectDownloadButton>()

                if (isMovie) {
                    val (liveSources, dlButtons) = resolveEpisodeStreams(subjectId, detailPath, 0, 0, title, language)
                    resolvedFirstDownloadButtons = dlButtons
                    episodes.add(
                        EpisodeItem(
                            id = "mb-movie-$subjectId",
                            label = "Full Movie (CinePulse HD)",
                            number = 1,
                            rangeStart = 1,
                            rangeEnd = 1,
                            kind = "movie",
                            sources = liveSources
                        )
                    )
                } else {
                    for ((sIdx, sEl) in seasonsList.withIndex()) {
                        val sObj = sEl as? JsonObject ?: continue
                        val seNum = sObj["se"]?.jsonPrimitive?.intOrNull ?: (sIdx + 1)
                        val maxEp = maxOf(1, sObj["maxEp"]?.jsonPrimitive?.intOrNull ?: 1)
                        val allEpStr = sObj["allEp"]?.jsonPrimitive?.contentOrNull.orEmpty()
                        val epNums = allEpStr.split(",").mapNotNull { it.trim().toIntOrNull() }.filter { it > 0 }
                            .ifEmpty { (1..maxEp).toList() }

                        for ((eIdx, epNum) in epNums.withIndex()) {
                            val resolved = if (sIdx == 0 && eIdx == 0) {
                                resolveEpisodeStreams(subjectId, detailPath, seNum, epNum, title, language)
                            } else {
                                emptyList<StreamSource>() to emptyList()
                            }
                            if (sIdx == 0 && eIdx == 0) resolvedFirstDownloadButtons = resolved.second
                            episodes.add(
                                EpisodeItem(
                                    id = "mb-ep-$subjectId-s$seNum-e$epNum",
                                    label = "S%02dE%02d • Episode %d".format(seNum, epNum, epNum),
                                    number = epNum,
                                    rangeStart = epNum,
                                    rangeEnd = epNum,
                                    season = seNum,
                                    kind = "episode",
                                    sources = resolved.first
                                )
                            )
                        }
                    }
                }

                val cast = staffList.take(12).mapNotNull { cEl ->
                    val cObj = cEl as? JsonObject ?: return@mapNotNull null
                    val cName = cObj["name"]?.jsonPrimitive?.contentOrNull ?: return@mapNotNull null
                    CastMember(
                        name = cName,
                        role = cObj["character"]?.jsonPrimitive?.contentOrNull
                            ?: cObj["role"]?.jsonPrimitive?.contentOrNull ?: "Cast",
                        photo = cObj["avatarUrl"]?.jsonPrimitive?.contentOrNull
                            ?: cObj["avatar"]?.jsonPrimitive?.contentOrNull ?: ""
                    )
                }

                val stillsUrl = subject["stills"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull
                MovieDetailData(
                    title = title,
                    url = rawPath,
                    poster = poster,
                    qualityNote = "1080p / 720p / 480p • $language",
                    typeBadge = if (subjectType == 2) "SERIES" else "MOVIE",
                    language = language,
                    quality = "1080p FHD",
                    genre = genre,
                    resolution = "1080p | 720p | 480p | 360p",
                    releaseDate = releaseDate,
                    storyline = storyline,
                    screenshots = listOfNotNull(stillsUrl),
                    episodes = episodes,
                    downloadButtons = resolvedFirstDownloadButtons,
                    cast = cast,
                    dubs = dubs,
                    uploadedBy = "MovieBox Official",
                    communityScore = CommunityScore(
                        recommendedPercent = (ratingVal * 10).toInt().coerceIn(75, 99),
                        totalVotes = subject["imdbRatingCount"]?.jsonPrimitive?.intOrNull ?: 1420,
                        verdict = "CinePulse HD Verified"
                    )
                )
            }
        }.getOrNull()
    }

    suspend fun resolveEpisodeStreams(
        subjectId: String,
        detailPath: String,
        season: Int,
        ep: Int,
        title: String,
        language: String
    ): Pair<List<StreamSource>, List<DirectDownloadButton>> = withContext(Dispatchers.IO) {
        val emptyResult: Pair<List<StreamSource>, List<DirectDownloadButton>> = emptyList<StreamSource>() to emptyList()
        runCatching<Pair<List<StreamSource>, List<DirectDownloadButton>>> {
            val req = buildBffRequest(
                "$BASE_URL/wefeed-h5api-bff/subject/play?subjectId=${URLEncoder.encode(subjectId, "UTF-8")}&se=$season&ep=$ep&detailPath=${URLEncoder.encode(detailPath, "UTF-8")}&streamSignType=1",
                referer = "${PLAYBACK_REFERER}movies/$detailPath?id=${URLEncoder.encode(subjectId, "UTF-8")}"
            )
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use emptyResult
                val body = res.body?.string().orEmpty()
                val root = NetworkProviders.json.parseToJsonElement(body).jsonObject
                val streams = root["data"]?.jsonObject?.get("streams")?.jsonArray ?: return@use emptyResult

                val sources = ArrayList<StreamSource>()
                val buttons = ArrayList<DirectDownloadButton>()
                for ((idx, sEl) in streams.withIndex()) {
                    val sObj = sEl as? JsonObject ?: continue
                    val streamUrl = sObj["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    if (streamUrl.isBlank()) continue
                    val qInt = sObj["resolutions"]?.jsonPrimitive?.contentOrNull?.toIntOrNull() ?: 720
                    val format = sObj["format"]?.jsonPrimitive?.contentOrNull?.lowercase() ?: "mp4"
                    val sizeBytes = sObj["size"]?.jsonPrimitive?.contentOrNull?.toLongOrNull() ?: 0L
                    val sizeMb = if (sizeBytes > 0) "${sizeBytes / (1024 * 1024)} MB" else ""
                    val streamId = sObj["id"]?.jsonPrimitive?.contentOrNull ?: "mb-$subjectId-$season-$ep-$idx"
                    val qLabel = if (sizeMb.isNotBlank()) "${qInt}p ($sizeMb)" else "${qInt}p HD"

                    sources.add(
                        StreamSource(
                            id = streamId,
                            quality = qInt,
                            qualityLabel = qLabel,
                            audio = language,
                            audioLanguages = listOf(language),
                            provider = "MovieBox ${qInt}p",
                            url = streamUrl,
                            downloadUrl = streamUrl,
                            type = format,
                            name = "$title (${qInt}p)",
                            referer = PLAYBACK_REFERER,
                            sizeLabel = sizeMb
                        )
                    )
                    buttons.add(
                        DirectDownloadButton(
                            label = "MovieBox Direct ${qInt}p${if (sizeMb.isNotBlank()) " • $sizeMb" else ""}",
                            url = streamUrl,
                            quality = "${qInt}p",
                            size = sizeMb
                        )
                    )
                }
                sources.sortBy {
                    when (it.quality) {
                        480 -> 0
                        720 -> 1
                        360 -> 2
                        1080 -> 3
                        else -> 4
                    }
                }
                sources.toList() to buttons.toList()
            }
        }.getOrDefault(emptyResult)
    }

    suspend fun fetchNativeCaptions(subjectId: String, streamId: String, detailPath: String): List<AvailableSubtitleTrack> =
        withContext(Dispatchers.IO) {
            if (subjectId.isBlank() || streamId.isBlank()) return@withContext emptyList()
            runCatching {
                val req = buildBffRequest(
                    "$BASE_URL/wefeed-h5api-bff/subject/caption?format=MP4&id=${URLEncoder.encode(streamId, "UTF-8")}&subjectId=${URLEncoder.encode(subjectId, "UTF-8")}",
                    referer = "$BASE_URL/movies/$detailPath"
                )
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    val caps = root["data"]?.jsonObject?.get("captions")?.jsonArray ?: return@use emptyList()
                    caps.mapIndexedNotNull { idx, el ->
                        val obj = el as? JsonObject ?: return@mapIndexedNotNull null
                        val url = obj["url"]?.jsonPrimitive?.contentOrNull ?: return@mapIndexedNotNull null
                        val lan = obj["lan"]?.jsonPrimitive?.contentOrNull ?: "en"
                        val lanName = obj["lanName"]?.jsonPrimitive?.contentOrNull ?: lan
                        val isBn = lan.lowercase().startsWith("bn") || lanName.contains("bengali", true) || lanName.contains("bangla", true)
                        AvailableSubtitleTrack(
                            id = "mb-cap-$idx",
                            url = url,
                            lang = lan,
                            label = if (isBn) "বাংলা সাবটাইটেল (MovieBox)" else "$lanName (MovieBox)",
                            releaseName = lanName,
                            isBanglaNative = isBn
                        )
                    }
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchEveryoneSearchKeywords(): List<String> = withContext(Dispatchers.IO) {
        runCatching {
            val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/subject/everyone-search")
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use emptyList()
                val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                root["data"]?.jsonObject?.get("everyoneSearch")?.jsonArray?.mapNotNull {
                    it.jsonObject["title"]?.jsonPrimitive?.contentOrNull
                }.orEmpty()
            }
        }.getOrDefault(emptyList())
    }

    suspend fun fetchRankingList(id: String = "872031290915189720", page: Int = 1, perPage: Int = 20): List<MovieCardItem> =
        withContext(Dispatchers.IO) {
            runCatching {
                val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/ranking-list/content?id=${URLEncoder.encode(id, "UTF-8")}&page=$page&perPage=$perPage")
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    root["data"]?.jsonObject?.get("subjectList")?.jsonArray?.mapNotNull {
                        mapSubjectToCard(it as? JsonObject)
                    }.orEmpty()
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchPlatformPlaylist(platform: String, page: Int = 1, perPage: Int = 6): List<MovieCardItem> =
        withContext(Dispatchers.IO) {
            val safePerPage = perPage.coerceIn(1, 6) // MovieBox rejects >6 with 400
            runCatching {
                val req = buildBffRequest(
                    "$BASE_URL/wefeed-h5api-bff/platform/play-list?page=$page&perPage=$safePerPage&platform=${URLEncoder.encode(platform, "UTF-8")}"
                )
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    val months = root["data"]?.jsonObject?.get("monthList")?.jsonArray.orEmpty()
                    months.flatMap { m ->
                        (m as? JsonObject)?.get("subjects")?.jsonArray?.mapNotNull { mapSubjectToCard(it as? JsonObject) }.orEmpty()
                    }
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchRelatedMovies(subjectId: String, page: Int = 1, perPage: Int = 18): List<MovieCardItem> =
        withContext(Dispatchers.IO) {
            runCatching {
                val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/subject/detail-rec?subjectId=${URLEncoder.encode(subjectId, "UTF-8")}&page=$page&perPage=$perPage")
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    root["data"]?.jsonObject?.get("items")?.jsonArray?.mapNotNull { mapSubjectToCard(it as? JsonObject) }.orEmpty()
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchUpcoming(page: Int = 1, perPage: Int = 24): List<MovieCardItem> =
        withContext(Dispatchers.IO) {
            runCatching {
                val req = buildBffRequest("$BASE_URL/wefeed-h5api-bff/upcoming-subject-list?page=$page&perPage=$perPage")
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use emptyList()
                    val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                    root["data"]?.jsonObject?.get("items")?.jsonArray?.mapNotNull { mapSubjectToCard(it as? JsonObject) }.orEmpty()
                }
            }.getOrDefault(emptyList())
        }

    suspend fun fetchLiveSportsMatchesRaw(): String? = withContext(Dispatchers.IO) {
        runCatching {
            val req = buildBffRequest("$SPORTS_BASE_URL/wefeed-h5api-bff/live/match-list-v5")
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) res.body?.string() else null
            }
        }.getOrNull()
    }

    suspend fun pingHealth(): NodeHealthResult = withContext(Dispatchers.IO) {
        val start = System.currentTimeMillis()
        val ok = runCatching {
            val req = Request.Builder()
                .url("$BASE_URL/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox")
                .header("User-Agent", NetworkProviders.USER_AGENT)
                .header("X-Client-Token", generateClientToken())
                .build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { it.isSuccessful }
        }.getOrDefault(false)
        NodeHealthResult(
            id = "node-moviebox",
            name = "MovieBox Global 4K/1080p",
            domain = "h5-api.aoneroom.com",
            latencyMs = System.currentTimeMillis() - start,
            online = ok
        )
    }

    private fun mapSubjectToCard(raw: JsonObject?): MovieCardItem? {
        if (raw == null) return null
        val subjectId = raw["subjectId"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
        val rawTitle = raw["title"]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()
        if (subjectId.isEmpty() || rawTitle.isEmpty()) return null
        if (raw["subjectType"]?.jsonPrimitive?.intOrNull == 9) return null

        val detailSlug = raw["detailPath"]?.jsonPrimitive?.contentOrNull?.trim()
            ?: rawTitle.lowercase().replace(Regex("[^a-z0-9-]+"), "-").trim('-')
        val itemPath = "/mb/$subjectId/${detailSlug.ifBlank { "movie" }}"
        val year = raw["releaseDate"]?.jsonPrimitive?.contentOrNull?.substringBefore("-").orEmpty()
        val hasYear = Regex("""\b(19|20)\d{2}\b""").containsMatchIn(rawTitle)
        val displayTitle = if (year.length == 4 && !hasYear) "$rawTitle ($year)" else rawTitle

        val poster = raw["cover"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull
            ?: raw["image"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull
            ?: raw["stills"]?.jsonObject?.get("url")?.jsonPrimitive?.contentOrNull
            ?: ""
        if (poster.isBlank()) return null

        val ratingVal = raw["imdbRatingValue"]?.jsonPrimitive?.contentOrNull?.toDoubleOrNull()
            ?: raw["imdbRate"]?.jsonPrimitive?.contentOrNull?.toDoubleOrNull() ?: 8.2
        val subjectType = raw["subjectType"]?.jsonPrimitive?.intOrNull ?: 1
        val genreStr = raw["genre"]?.jsonPrimitive?.contentOrNull?.uppercase().orEmpty()
        val countryStr = raw["countryName"]?.jsonPrimitive?.contentOrNull?.uppercase().orEmpty()
        val cornerStr = raw["corner"]?.jsonPrimitive?.contentOrNull?.trim()?.uppercase().orEmpty()

        val typeBadge = when {
            subjectType == 1006 || genreStr.contains("ANIMATION") || countryStr == "JAPAN" ->
                if (subjectType == 2) "ANIME" else "MOVIE"
            subjectType == 2 ->
                if (countryStr.contains("KOREA") || countryStr.contains("CHINA") || countryStr.contains("TURKEY")) "DRAMA" else "SERIES"
            else -> "MOVIE"
        }

        val dubsList = (raw["dubs"] as? JsonArray)?.mapNotNull {
            it.jsonObject["lanName"]?.jsonPrimitive?.contentOrNull
        } ?: emptyList()

        val language = when {
            cornerStr.contains("BENGALI") || cornerStr.contains("BANGLA") ||
                Regex("""\[(bengali|bangla)]""", RegexOption.IGNORE_CASE).containsMatchIn(rawTitle) -> "BANGLA DUBBED"
            cornerStr.contains("HINDI") || Regex("""\[hindi]""", RegexOption.IGNORE_CASE).containsMatchIn(rawTitle) ->
                if (!countryStr.contains("INDIA")) "HINDI DUBBED" else "HINDI"
            cornerStr.isNotBlank() -> cornerStr
            dubsList.isNotEmpty() -> dubsList.first().uppercase()
            countryStr.contains("BANGLADESH") -> "BANGLA"
            countryStr.contains("INDIA") -> "HINDI"
            countryStr.contains("KOREA") -> "KOREAN"
            countryStr.contains("JAPAN") -> "JAPANESE"
            else -> "ENGLISH"
        }

        val epPill = if (subjectType == 2) {
            Regex("""\bS\d+(?:-S?\d+)?""", RegexOption.IGNORE_CASE).find(rawTitle)?.value?.uppercase() ?: "FULL SERIES"
        } else ""

        return MovieCardItem(
            id = "mb_$subjectId",
            title = displayTitle,
            url = itemPath,
            path = itemPath,
            poster = poster,
            description = raw["description"]?.jsonPrimitive?.contentOrNull,
            country = raw["countryName"]?.jsonPrimitive?.contentOrNull?.trim(),
            sportGenre = raw["genre"]?.jsonPrimitive?.contentOrNull?.trim(),
            quality = "1080p FHD",
            views = "★ %.1f".format(ratingVal),
            rating = "%.1f".format(ratingVal),
            language = language,
            typeBadge = typeBadge,
            timeAgo = if (year.length == 4) year else "HD Release",
            episodePill = epPill,
            isAdult = raw["isPornographic"]?.jsonPrimitive?.booleanOrNull ?: false,
            uploadedAtMs = System.currentTimeMillis() - 3600_000L,
            sourceSite = "MOVIEBOX"
        )
    }

    private fun inferTitleLanguage(title: String): String = when {
        Regex("""\[hindi]|\bhindi\s*dub""", RegexOption.IGNORE_CASE).containsMatchIn(title) -> "Hindi dub"
        Regex("""\[bengali]|\[bangla]|\bbangla\s*dub""", RegexOption.IGNORE_CASE).containsMatchIn(title) -> "Bangla dub"
        Regex("""\[tamil]""", RegexOption.IGNORE_CASE).containsMatchIn(title) -> "Tamil dub"
        Regex("""\[telugu]""", RegexOption.IGNORE_CASE).containsMatchIn(title) -> "Telugu dub"
        else -> "Original Audio"
    }

    private fun mapShelfBnTitle(title: String): String {
        val low = title.lowercase()
        return when {
            low.contains("series") -> "জনপ্রিয় ওয়েব সিরিজ"
            low.contains("movie") -> "জনপ্রিয় মুভি কালেকশন"
            low.contains("anime") || low.contains("animation") -> "অ্যানিমে ও অ্যানিমেশন"
            low.contains("comedy") -> "সেরা কমেডি ও হাসির মুভি"
            low.contains("fantasy") -> "ফ্যান্টাসি ও অ্যাডভেঞ্চার"
            low.contains("horror") -> "হরর ও ভৌতিক মুভি"
            low.contains("action") -> "অ্যাকশন ব্লকবাস্টার"
            else -> "ট্রেন্ডিং কালেকশন"
        }
    }

    private fun mapShelfCategoryPath(title: String): String {
        val low = title.lowercase()
        return when {
            low.contains("series") -> "/type/series"
            low.contains("anime") || low.contains("animation") -> "/anime"
            low.contains("comedy") -> "/genre/comedy"
            low.contains("fantasy") -> "/genre/fantasy"
            low.contains("horror") -> "/genre/horror"
            low.contains("action") -> "/genre/action"
            low.contains("bengali") || low.contains("bangla") -> "/language/bangla"
            low.contains("hindi") || low.contains("bollywood") -> "/bollywood"
            else -> "/type/movies"
        }
    }

    private fun mapCategoryPathToSearchKeyword(path: String): String? = when (path) {
        "/" -> null
        "/language/bangla", "/language/bangla-dubbed" -> "Bangla"
        "/bollywood", "/language/hindi", "/language/hindi-dubbed" -> "Hindi"
        "/southIndian", "/language/tamil", "/language/telugu" -> "Tamil"
        "/anime", "/genre/animation", "/category/anime-hindi" -> "Anime"
        "/drama", "/language/korean" -> "Korean"
        "/genre/action" -> "Action"
        "/genre/horror" -> "Horror"
        "/genre/thriller" -> "Thriller"
        "/genre/comedy" -> "Comedy"
        "/genre/romance" -> "Romance"
        "/genre/sci-fi" -> "Sci-Fi"
        "/collection/mcu-marvel-cinematic-universe" -> "Avengers"
        "/collection/dc-universe-dceu-dcu" -> "Batman"
        else -> null
    }
}
