package com.cinepulse.app.data.remote

import android.util.Base64
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.CastMember
import com.cinepulse.app.model.CommunityScore
import com.cinepulse.app.model.DirectDownloadButton
import com.cinepulse.app.model.EpisodeItem
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.MovieDetailData
import com.cinepulse.app.model.NodeHealthResult
import com.cinepulse.app.model.StreamSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.contentOrNull
import okhttp3.Request
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class MovieLinkBdClient {
    companion object {
        val MIRROR_ORIGINS = listOf(
            "https://pzpn8a.movielinkbd.at",
            "https://movielinkbd.at",
            "https://movielinkbd.com",
            "https://movielinkbd.one",
            "https://movielinkbd.work"
        )
    }

    @Volatile
    private var preferredOrigin: String = MIRROR_ORIGINS.first()

    suspend fun fetchCatalog(path: String, page: Int, query: String): Pair<List<MovieCardItem>, Int> =
        withContext(Dispatchers.IO) {
            val cleanBase = when {
                path.isBlank() || path == "/" || path == "/hot-dhamaka" || path == "/new-uploads" || path == "/new-releases" -> "/"
                path.startsWith("/") -> path
                else -> "/$path"
            }
            val targetPath = when {
                query.isNotBlank() -> "/search?q=${URLEncoder.encode(query.trim(), "UTF-8")}"
                page > 1 -> "${if (cleanBase == "/") "" else cleanBase.trimEnd('/')}/page/$page"
                else -> cleanBase
            }

            val (html, _) = fetchHtmlFromMirrors(targetPath)
                ?: return@withContext emptyList<MovieCardItem>() to 520
            parseCatalogHtml(html)
        }

    suspend fun fetchDetail(path: String, titleHint: String): MovieDetailData? =
        withContext(Dispatchers.IO) {
            val (firstHtml, firstOrigin) = fetchHtmlFromMirrors(path) ?: return@withContext null
            var html = firstHtml
            var origin = firstOrigin

            if (!html.contains("mlbdInlinePlayerData") && titleHint.isNotBlank()) {
                val cleanQ = CinemaUtils.extractBaseSeriesTitle(titleHint)
                    .split(Regex("\\s+"))
                    .take(4)
                    .joinToString(" ")
                if (cleanQ.isNotBlank()) {
                    val searchRes = fetchHtmlFromMirrors("/search?q=${URLEncoder.encode(cleanQ, "UTF-8")}")
                    if (searchRes != null) {
                        val (items, _) = parseCatalogHtml(searchRes.first)
                        val firstMatch = items.firstOrNull()
                        if (firstMatch != null) {
                            val resolved = fetchHtmlFromMirrors(firstMatch.path)
                            if (resolved != null) {
                                html = resolved.first
                                origin = resolved.second
                            }
                        }
                    }
                }
            }
            parseDetailHtml(html, path, origin)
        }

    suspend fun pingMirrors(): List<NodeHealthResult> = withContext(Dispatchers.IO) {
        MIRROR_ORIGINS.mapIndexed { idx, origin ->
            val start = System.currentTimeMillis()
            val ok = runCatching {
                val req = Request.Builder()
                    .url(origin)
                    .head()
                    .header("User-Agent", NetworkProviders.USER_AGENT)
                    .build()
                NetworkProviders.okHttpClient.newCall(req).execute().use { it.code < 500 }
            }.getOrDefault(false)
            val latency = System.currentTimeMillis() - start
            NodeHealthResult(
                id = "mlbd-$idx",
                name = "MovieLinkBD Mirror #${idx + 1}",
                domain = origin.removePrefix("https://"),
                latencyMs = latency,
                online = ok
            )
        }
    }

    private fun fetchHtmlFromMirrors(relativePath: String): Pair<String, String>? {
        val cleanPath = if (relativePath.startsWith("http")) {
            runCatching {
                val u = URL(relativePath)
                u.path + if (!u.query.isNullOrEmpty()) "?${u.query}" else ""
            }.getOrDefault("/")
        } else if (relativePath.startsWith("/")) relativePath else "/$relativePath"

        val orderedOrigins = listOf(preferredOrigin) + MIRROR_ORIGINS.filter { it != preferredOrigin }
        val fastClient = NetworkProviders.okHttpClient.newBuilder()
            .callTimeout(6, TimeUnit.SECONDS)
            .build()

        for (origin in orderedOrigins) {
            val result = runCatching {
                val req = Request.Builder()
                    .url("$origin$cleanPath")
                    .header("User-Agent", NetworkProviders.USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                    .header("Cookie", "mlbd_show18=1; hide18On=false")
                    .header("Referer", "$origin/")
                    .build()
                fastClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use null
                    val body = res.body?.string().orEmpty()
                    if (body.length > 1000 && (body.contains("movie-card") || body.contains("mlbdInlinePlayerData"))) {
                        val finalUrl = res.request.url
                        val finalOrigin = "${finalUrl.scheme}://${finalUrl.host}"
                        preferredOrigin = finalOrigin
                        body to finalOrigin
                    } else null
                }
            }.getOrNull()
            if (result != null) return result
        }
        return null
    }

    private fun parseCatalogHtml(html: String): Pair<List<MovieCardItem>, Int> {
        val bodyIdx = html.indexOf("<body", ignoreCase = true)
        val body = if (bodyIdx >= 0) html.substring(bodyIdx) else html
        val blocks = body.split(Regex("""<div\s+class="movie-card"""", RegexOption.IGNORE_CASE)).drop(1)
        val items = ArrayList<MovieCardItem>(blocks.size)
        val seen = HashSet<String>()

        val titleRx = Regex("""class=["']title["'][^>]*>([\s\S]*?)</a>""", RegexOption.IGNORE_CASE)
        val altRx = Regex("""alt=["']([^"']+)["']""", RegexOption.IGNORE_CASE)
        val hrefRx = Regex("""<a[^>]+href=["']([^"']+)["']""", RegexOption.IGNORE_CASE)
        val dataSrcRx = Regex("""data-src=["'](https?://[^"']+)["']""", RegexOption.IGNORE_CASE)
        val srcRx = Regex("""src=["'](https?://[^"']+)["']""", RegexOption.IGNORE_CASE)
        val qualityRx = Regex("""<span\s+class=["']quality["'][^>]*>([\s\S]*?)</span>""", RegexOption.IGNORE_CASE)
        val langRx = Regex("""<span\s+class=["']language["'][^>]*>([\s\S]*?)</span>""", RegexOption.IGNORE_CASE)
        val viewsRx = Regex("""<span\s+class=["']views-badge-top["'][^>]*>[\s\S]*?</i>\s*([^<]+)</span>""", RegexOption.IGNORE_CASE)
        val timeRx = Regex("""<div\s+class=["']upload-time["'][^>]*>([\s\S]*?)</div>""", RegexOption.IGNORE_CASE)
        val epRx = Regex("""<span\s+class=["']badge ep-badge[^"']*["'][^>]*>([\s\S]*?)</span>""", RegexOption.IGNORE_CASE)

        for (block in blocks) {
            val chunk = block.take(3200)
            if (chunk.contains("'+esc(") || chunk.contains("\${")) continue
            val rawHref = hrefRx.find(chunk)?.groupValues?.getOrNull(1)?.trim() ?: continue
            if (rawHref.isBlank() || rawHref.contains("'+") || rawHref == "#") continue

            val itemPath = if (rawHref.startsWith("http")) {
                runCatching { URL(rawHref).path }.getOrDefault(rawHref)
            } else if (rawHref.startsWith("/")) rawHref else "/$rawHref"

            if (!seen.add(itemPath)) continue
            val rawTitle = titleRx.find(chunk)?.groupValues?.getOrNull(1)
                ?: altRx.find(chunk)?.groupValues?.getOrNull(1)
                ?: continue
            val title = decodeHtmlEntities(rawTitle)
            if (title.isBlank()) continue

            val poster = dataSrcRx.find(chunk)?.groupValues?.getOrNull(1)?.trim()
                ?: srcRx.find(chunk)?.groupValues?.getOrNull(1)?.trim()
                ?: ""
            val quality = decodeHtmlEntities(qualityRx.find(chunk)?.groupValues?.getOrNull(1) ?: "WEB-DL")
            val language = decodeHtmlEntities(langRx.find(chunk)?.groupValues?.getOrNull(1) ?: "MULTI")
            val views = decodeHtmlEntities(viewsRx.find(chunk)?.groupValues?.getOrNull(1) ?: "2.4K")
            val rawTimeAgo = decodeHtmlEntities(timeRx.find(chunk)?.groupValues?.getOrNull(1) ?: "Recently added")
            var epPill = decodeHtmlEntities(epRx.find(chunk)?.groupValues?.getOrNull(1) ?: "")

            if (epPill.isBlank() && rawTimeAgo.isNotBlank()) {
                val rescued = Regex("""\b(S\d+\s*[|·•-]\s*Ep(?:isode)?\s*\d+[^\n]*|S\d+\s+Ep(?:isode)?\s*\d+[^\n]*|Ep(?:isode)?\s*\d+(?:\s*[-–]\s*\d+)?(?:\s*(?:Added|Completed|Full))?)""", RegexOption.IGNORE_CASE)
                    .find(rawTimeAgo)
                if (rescued != null) epPill = rescued.groupValues[1].trim()
            }

            val isPinned = chunk.contains("pin-badge") || chunk.contains("data-pin=\"1\"")
            val isAdult = chunk.contains("data-18=\"1\"") || itemPath.contains("18plus") || epPill.uppercase().contains("18+")
            val typeBadge = when {
                itemPath.contains("/anime/") -> "ANIME"
                itemPath.contains("/drama/") -> "DRAMA"
                itemPath.contains("/series/") || epPill.isNotBlank() -> "SERIES"
                else -> "MOVIE"
            }

            items.add(
                MovieCardItem(
                    id = itemPath.replace(Regex("[^a-zA-Z0-9_-]"), "_"),
                    title = title,
                    url = itemPath,
                    path = itemPath,
                    poster = poster,
                    quality = quality.ifBlank { "HD" },
                    views = views.ifBlank { "1.9K" },
                    language = language.ifBlank { "MULTI" },
                    typeBadge = typeBadge,
                    timeAgo = rawTimeAgo,
                    episodePill = epPill,
                    isPinned = isPinned,
                    isAdult = isAdult,
                    sourceSite = "MOVIELINKBD"
                )
            )
        }

        val maxPage = Regex("""/page/(\d+)""").findAll(body)
            .mapNotNull { it.groupValues[1].toIntOrNull() }
            .filter { it in 1..2000 }
            .maxOrNull() ?: 520

        return items to maxPage
    }

    private fun parseDetailHtml(html: String, itemPath: String, origin: String): MovieDetailData {
        var inlineJson: JsonObject? = null
        val scriptMatch = Regex(
            """<script[^>]*id=["']mlbdInlinePlayerData["'][^>]*data-s=["']([^"']+)["'][^>]*data-r=["'](\d+)["'][^>]*>([\s\S]*?)</script>""",
            RegexOption.IGNORE_CASE
        ).find(html)
        if (scriptMatch != null) {
            val seedHex = scriptMatch.groupValues[1]
            val rounds = scriptMatch.groupValues[2].toIntOrNull() ?: 600
            val encoded = scriptMatch.groupValues[3]
            val decoded = decodeMlbdCipher(encoded, seedHex, rounds)
            inlineJson = runCatching { NetworkProviders.json.parseToJsonElement(decoded).jsonObject }.getOrNull()
        }

        val downloadButtons = ArrayList<DirectDownloadButton>()
        val dlRegex = Regex(
            """<a[^>]*data-dl=["']([^"']+)["'][^>]*data-ds=["']([^"']+)["'][^>]*data-dr=["'](\d+)["'][^>]*>([\s\S]*?)</a>""",
            RegexOption.IGNORE_CASE
        )
        for (m in dlRegex.findAll(html)) {
            val decodedHref = decodeMlbdCipher(m.groupValues[1], m.groupValues[2], m.groupValues[3].toIntOrNull() ?: 300)
            val label = decodeHtmlEntities(m.groupValues[4])
            if (decodedHref.isNotBlank()) {
                val fullDlUrl = if (decodedHref.startsWith("http")) decodedHref
                else "$origin${if (decodedHref.startsWith("/")) "" else "/"}$decodedHref"
                val bracket = Regex("""\[(.*?)]""").find(label)?.groupValues?.getOrNull(1)
                val parts = bracket?.split("•")?.map { it.trim() } ?: emptyList()
                downloadButtons.add(
                    DirectDownloadButton(
                        label = label.ifBlank { "High-Speed Direct Download" },
                        url = fullDlUrl,
                        quality = parts.getOrNull(0) ?: "HD",
                        size = parts.getOrNull(1) ?: ""
                    )
                )
            }
        }

        val rawTitle = inlineJson?.get("title")?.jsonPrimitive?.contentOrNull
            ?: decodeHtmlEntities(Regex("""<h1[^>]*>([\s\S]*?)</h1>""", RegexOption.IGNORE_CASE).find(html)?.groupValues?.getOrNull(1) ?: "Cinema Title")
        val title = CinemaUtils.sanitizeBrandText(rawTitle)

        val poster = inlineJson?.get("poster")?.jsonPrimitive?.contentOrNull
            ?: Regex("""<div\s+class=["']image-container-view["'][\s\S]*?<img[^>]+src=["'](https?://[^"']+)["']""", RegexOption.IGNORE_CASE)
                .find(html)?.groupValues?.getOrNull(1).orEmpty()

        val qualityNote = CinemaUtils.sanitizeBrandText(
            decodeHtmlEntities(
                Regex("""<div\s+class=["']movie-info-view["'][\s\S]*?<p[^>]*>([\s\S]*?)</p>""", RegexOption.IGNORE_CASE)
                    .find(html)?.groupValues?.getOrNull(1) ?: "1080p Full HD Stream"
            )
        )

        fun extractInfoLine(keyword: String): String {
            val rx = Regex("""<p\s+class=["']info-line["'][^>]*>[\s\S]*?$keyword:?</b>([\s\S]*?)</p>""", RegexOption.IGNORE_CASE)
            return rx.find(html)?.groupValues?.getOrNull(1)?.let { decodeHtmlEntities(it) }.orEmpty()
        }

        val genre = extractInfoLine("Genre").ifBlank { "Cinema, Entertainment" }
        val language = extractInfoLine("Language").ifBlank { "Multi Audio" }
        val quality = extractInfoLine("Quality").ifBlank { "WEB-DL" }
        val resolution = extractInfoLine("Resolution").ifBlank { "1080p | 720p | 480p" }
        val releaseDate = extractInfoLine("Released").ifBlank { "2026" }

        val storyline = CinemaUtils.sanitizeBrandText(
            decodeHtmlEntities(
                Regex("""<p\s+class=["']story-text["'][^>]*>([\s\S]*?)</p>""", RegexOption.IGNORE_CASE)
                    .find(html)?.groupValues?.getOrNull(1)
                    ?: Regex("""<meta\s+name=["']description["']\s+content=["']([^"']+)["']""", RegexOption.IGNORE_CASE)
                        .find(html)?.groupValues?.getOrNull(1)
                    ?: ""
            )
        )

        val trailerId = Regex("""data-mlbd-trailer=["']([a-zA-Z0-9_-]{6,20})["']""", RegexOption.IGNORE_CASE)
            .find(html)?.groupValues?.getOrNull(1).orEmpty()

        val cast = ArrayList<CastMember>()
        val castRx = Regex(
            """<a\s+class=["']mlbd-cast__p["'][^>]+href=["'][^"']+["'][^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["'][^>]*>[\s\S]*?<b>([\s\S]*?)</b>[\s\S]*?<small>([\s\S]*?)</small>""",
            RegexOption.IGNORE_CASE
        )
        for (m in castRx.findAll(html)) {
            val actorName = decodeHtmlEntities(m.groupValues[2])
            if (actorName.isNotBlank()) {
                cast.add(
                    CastMember(
                        name = actorName,
                        role = decodeHtmlEntities(m.groupValues[3]),
                        photo = m.groupValues[1]
                    )
                )
            }
            if (cast.size >= 12) break
        }

        val episodes = (inlineJson?.get("episodes") as? JsonArray)?.mapIndexedNotNull { idx, epEl ->
            val epObj = epEl as? JsonObject ?: return@mapIndexedNotNull null
            val rawSources = (epObj["sources"] as? JsonArray)?.mapIndexedNotNull { sIdx, sEl ->
                val sObj = sEl as? JsonObject ?: return@mapIndexedNotNull null
                val rawUrl = sObj["url"]?.jsonPrimitive?.contentOrNull.orEmpty()
                val rawDl = sObj["download_url"]?.jsonPrimitive?.contentOrNull ?: rawUrl
                if (rawUrl.isBlank() && rawDl.isBlank()) return@mapIndexedNotNull null
                val fullStream = if (rawUrl.startsWith("http")) rawUrl
                else if (rawUrl.isNotBlank()) "$origin${if (rawUrl.startsWith("/")) "" else "/"}$rawUrl" else ""
                val fullDl = if (rawDl.startsWith("http")) rawDl
                else if (rawDl.isNotBlank()) "$origin${if (rawDl.startsWith("/")) "" else "/"}$rawDl" else ""
                val qLabel = sObj["quality_label"]?.jsonPrimitive?.contentOrNull ?: ""
                val sName = CinemaUtils.sanitizeBrandText(sObj["name"]?.jsonPrimitive?.contentOrNull ?: title)
                val qInt = inferQuality("$qLabel $sName", sObj["quality"]?.jsonPrimitive?.intOrNull)
                val audioVal = CinemaUtils.sanitizeBrandText(sObj["audio"]?.jsonPrimitive?.contentOrNull ?: "Multi Audio")
                val langs = (sObj["audio_languages"] as? JsonArray)?.mapNotNull {
                    it.jsonPrimitive.contentOrNull?.let { l -> CinemaUtils.sanitizeBrandText(l) }
                } ?: listOf(audioVal)
                StreamSource(
                    id = sObj["id"]?.jsonPrimitive?.contentOrNull ?: "src-$idx-$qInt-$sIdx",
                    quality = qInt,
                    qualityLabel = qLabel.ifBlank { "${qInt}p" },
                    audio = audioVal,
                    audioLanguages = langs,
                    provider = "MovieLinkBD Cloud #${sIdx + 1}",
                    url = fullStream,
                    downloadUrl = fullDl,
                    type = sObj["type"]?.jsonPrimitive?.contentOrNull?.lowercase() ?: "mkv",
                    name = sName,
                    screenshot = sObj["screenshot"]?.jsonPrimitive?.contentOrNull,
                    referer = "$origin/"
                )
            }?.sortedByDescending { scoreSource(it) } ?: emptyList()

            if (rawSources.isEmpty()) return@mapIndexedNotNull null
            val epNum = epObj["number"]?.jsonPrimitive?.intOrNull
            val epSeason = epObj["season"]?.jsonPrimitive?.intOrNull
            val label = CinemaUtils.sanitizeBrandText(
                epObj["label"]?.jsonPrimitive?.contentOrNull ?: if (epNum != null) "Episode $epNum" else "Full Movie"
            )
            EpisodeItem(
                id = epObj["id"]?.jsonPrimitive?.contentOrNull ?: "ep-${idx + 1}",
                label = label,
                number = epNum,
                rangeStart = epObj["range_start"]?.jsonPrimitive?.intOrNull ?: epNum,
                rangeEnd = epObj["range_end"]?.jsonPrimitive?.intOrNull ?: epNum,
                season = epSeason,
                kind = epObj["kind"]?.jsonPrimitive?.contentOrNull ?: if (epNum != null) "episode" else "movie",
                sources = rawSources
            )
        } ?: emptyList()

        val screenshots = (inlineJson?.get("screenshots") as? JsonArray)?.mapNotNull {
            it.jsonObject["url"]?.jsonPrimitive?.contentOrNull
        } ?: emptyList()

        return MovieDetailData(
            title = title,
            url = itemPath,
            poster = poster,
            qualityNote = qualityNote,
            typeBadge = if (inlineJson?.get("content_type")?.jsonPrimitive?.contentOrNull == "series" || episodes.size > 1) "SERIES" else "MOVIE",
            language = language,
            quality = quality,
            genre = genre,
            resolution = resolution,
            releaseDate = releaseDate,
            storyline = storyline,
            youtubeTrailerId = trailerId,
            screenshots = screenshots,
            episodes = episodes,
            downloadButtons = downloadButtons,
            cast = cast,
            uploadedBy = "MovieLinkBD Mirror",
            communityScore = CommunityScore(92, 420, "Massive Hit")
        )
    }

    private fun inferQuality(combined: String, rawQ: Int?): Int {
        val low = combined.lowercase()
        return when {
            Regex("""\b(2160p|4k)\b""").containsMatchIn(low) -> 2160
            Regex("""\b(1080p|full\s*hd)\b""").containsMatchIn(low) -> 1080
            Regex("""\b(480p|360p)\b""").containsMatchIn(low) -> 480
            Regex("""\b720p\b""").containsMatchIn(low) -> 720
            rawQ == 480 || rawQ == 720 || rawQ == 1080 || rawQ == 2160 -> rawQ
            low.contains("best quality") -> 1080
            else -> 720
        }
    }

    private fun scoreSource(src: StreamSource): Int {
        val isHevc = Regex("""\b(hevc|h\.?265|x265|10bit)\b""", RegexOption.IGNORE_CASE)
            .containsMatchIn("${src.name} ${src.qualityLabel}")
        var s = if (isHevc) 200 else 1000
        if (Regex("""\.(mp4|m4v|m3u8)(\?|$)""", RegexOption.IGNORE_CASE).containsMatchIn(src.url)) s += 120
        s += when (src.quality) {
            in 360..576 -> 650
            720 -> 500
            1080 -> 350
            2160 -> 150
            else -> 200
        }
        return s
    }

    fun decodeMlbdCipher(base64Str: String, hexSeed: String, rounds: Int): String {
        return runCatching {
            var x = hexSeed.trim().toLong(16) and 0xFFFFFFFFL
            for (i in 0 until rounds) {
                x = (x * 1103515245L + 12345L) and 0xFFFFFFFFL
            }
            val raw = Base64.decode(base64Str.trim(), Base64.DEFAULT)
            val out = ByteArray(raw.size)
            for (j in raw.indices) {
                x = (x * 1103515245L + 12345L) and 0xFFFFFFFFL
                val keyByte = ((x ushr 16) and 0xFFL).toInt()
                out[j] = ((raw[j].toInt() and 0xFF) xor keyByte).toByte()
            }
            String(out, Charsets.UTF_8)
        }.getOrDefault("")
    }

    private fun decodeHtmlEntities(str: String): String {
        val cleaned = str
            .replace("&ndash;", "–")
            .replace("&mdash;", "—")
            .replace("&#039;", "'")
            .replace("&#39;", "'")
            .replace("&quot;", "\"")
            .replace("&amp;", "&")
            .replace("&bull;", "•")
            .replace("&nbsp;", " ")
            .replace(Regex("<[^>]+>"), "")
            .trim()
        return CinemaUtils.sanitizeBrandText(cleaned)
    }
}
