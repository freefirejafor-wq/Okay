package com.cinepulse.app.data.remote

import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.AutoSubtitleResult
import com.cinepulse.app.model.AvailableSubtitleTrack
import com.cinepulse.app.model.SubtitleCue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.ConcurrentHashMap

class AutoBanglaSubtitleEngine(
    private val movieBoxClient: MovieBoxClient
) {
    private val resultCache = ConcurrentHashMap<String, AutoSubtitleResult>()
    private val cueCache = ConcurrentHashMap<String, List<SubtitleCue>>()
    private val lineTranslationCache = ConcurrentHashMap<String, String>()

    suspend fun fetchOrGenerateBanglaSubtitles(
        title: String,
        isSeries: Boolean,
        season: Int?,
        episode: Int?,
        moviePath: String?,
        streamId: String?
    ): AutoSubtitleResult? = withContext(Dispatchers.IO) {
        val cacheKey = "${CinemaUtils.getCanonicalTitleKey(title)}::s${season ?: 0}::e${episode ?: 0}"
        resultCache[cacheKey]?.let { return@withContext it }

        val tracks = ArrayList<AvailableSubtitleTrack>()
        if (!moviePath.isNullOrBlank() && moviePath.startsWith("/mb/") && !streamId.isNullOrBlank()) {
            val slug = moviePath.removePrefix("/mb/").substringAfter("/", "movie")
            val subjectId = moviePath.removePrefix("/mb/").substringBefore("/")
            tracks.addAll(movieBoxClient.fetchNativeCaptions(subjectId, streamId, slug))
        }

        val cleaned = cleanTitleForSearch(title)
        val imdbId = resolveImdbId(cleaned.first, cleaned.second, isSeries)
        if (!imdbId.isNullOrBlank()) {
            val openTracks = fetchOpenSubtitlesTracks(imdbId, isSeries, season ?: 1, episode ?: 1)
            tracks.addAll(openTracks)
        }

        if (tracks.isEmpty()) return@withContext null

        val chosenIdx = tracks.indexOfFirst { it.isBanglaNative }.takeIf { it >= 0 } ?: 0
        val chosen = tracks[chosenIdx]
        val rawCues = loadSubtitleCues(chosen.url)
        if (rawCues.isEmpty()) return@withContext null

        val finalCues = if (chosen.isBanglaNative) {
            rawCues
        } else {
            translateInitialWindow(rawCues, maxCues = 90)
        }

        val result = AutoSubtitleResult(
            cues = finalCues,
            sourceLabel = if (chosen.isBanglaNative) "বাংলা সাবটাইটেল (অরিজিনাল)" else "Auto বাংলা অনুবাদ (${chosen.label})",
            language = "bn",
            availableTracks = tracks,
            activeTrackIndex = chosenIdx,
            matchedImdbId = imdbId
        )
        resultCache[cacheKey] = result
        result
    }

    suspend fun translateAroundTime(cues: List<SubtitleCue>, currentPosMs: Long): List<SubtitleCue> =
        withContext(Dispatchers.IO) {
            if (cues.isEmpty()) return@withContext cues
            val centerIdx = cues.indexOfFirst { it.endMs >= currentPosMs }.let { if (it < 0) 0 else it }
            val start = maxOf(0, centerIdx - 5)
            val end = minOf(cues.size, centerIdx + 45)
            val toTranslateIndices = (start until end).filter { !cues[it].translated && !cues[it].keepBangla() }
            if (toTranslateIndices.isEmpty()) return@withContext cues

            val texts = toTranslateIndices.map { cues[it].originalText }
            val translated = translateBatchToBangla(texts)
            val updated = cues.toMutableList()
            for ((i, cueIdx) in toTranslateIndices.withIndex()) {
                val bnText = translated.getOrNull(i)
                if (!bnText.isNullOrBlank()) {
                    updated[cueIdx] = updated[cueIdx].copy(text = bnText, translated = true)
                }
            }
            updated
        }

    private suspend fun translateInitialWindow(cues: List<SubtitleCue>, maxCues: Int): List<SubtitleCue> {
        val sliceCount = minOf(maxCues, cues.size)
        val texts = cues.take(sliceCount).map { it.originalText }
        val translated = translateBatchToBangla(texts)
        return cues.mapIndexed { idx, cue ->
            val bn = if (idx < translated.size) translated[idx] else null
            if (!bn.isNullOrBlank()) cue.copy(text = bn, translated = true) else cue
        }
    }

    private suspend fun loadSubtitleCues(url: String): List<SubtitleCue> {
        cueCache[url]?.let { return it }
        val rawText = runCatching {
            val req = Request.Builder().url(url).header("User-Agent", NetworkProviders.USER_AGENT).build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) res.body?.string().orEmpty() else ""
            }
        }.getOrDefault("")
        if (rawText.isBlank()) return emptyList()
        val parsed = parseSrtOrVtt(rawText)
        if (parsed.isNotEmpty()) cueCache[url] = parsed
        return parsed
    }

    private fun resolveImdbId(cleanTitle: String, year: String?, isSeries: Boolean): String? {
        val q = cleanTitle.trim()
        if (q.length < 2) return null
        val firstChar = q.first().lowercaseChar().let { if (it in 'a'..'z') it else 'x' }
        val encoded = URLEncoder.encode(q, "UTF-8")
        val imdbSuggestUrl = "https://v3.sg.media-imdb.com/suggestion/$firstChar/$encoded.json"

        val fromImdb = runCatching {
            val req = Request.Builder().url(imdbSuggestUrl).header("User-Agent", NetworkProviders.USER_AGENT).build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use null
                val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                val arr = root["d"]?.jsonArray ?: return@use null
                val candidates = arr.mapNotNull { it as? JsonObject }.filter {
                    val id = it["id"]?.jsonPrimitive?.contentOrNull.orEmpty()
                    id.startsWith("tt")
                }
                val best = candidates.firstOrNull {
                    val yMatch = year == null || it["y"]?.jsonPrimitive?.contentOrNull == year
                    val typeOk = !isSeries || (it["q"]?.jsonPrimitive?.contentOrNull?.contains("series", true) == true)
                    yMatch && typeOk
                } ?: candidates.firstOrNull()
                best?.get("id")?.jsonPrimitive?.contentOrNull
            }
        }.getOrNull()
        if (!fromImdb.isNullOrBlank()) return fromImdb

        val typeStr = if (isSeries) "series" else "movie"
        return runCatching {
            val req = Request.Builder()
                .url("https://v3-cinemeta.strem.io/catalog/$typeStr/top/search=$encoded.json")
                .header("User-Agent", NetworkProviders.USER_AGENT)
                .build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use null
                val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                val metas = root["metas"]?.jsonArray ?: return@use null
                metas.firstOrNull()?.jsonObject?.get("imdb_id")?.jsonPrimitive?.contentOrNull
            }
        }.getOrNull()
    }

    private fun fetchOpenSubtitlesTracks(imdbId: String, isSeries: Boolean, season: Int, ep: Int): List<AvailableSubtitleTrack> {
        val url = if (isSeries) {
            "https://opensubtitles-v3.strem.io/subtitles/series/$imdbId:$season:$ep.json"
        } else {
            "https://opensubtitles-v3.strem.io/subtitles/movie/$imdbId.json"
        }
        return runCatching {
            val req = Request.Builder().url(url).header("User-Agent", NetworkProviders.USER_AGENT).build()
            NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@use emptyList()
                val root = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
                val subs = root["subtitles"]?.jsonArray ?: return@use emptyList()
                val all = subs.mapIndexedNotNull { idx, el ->
                    val obj = el as? JsonObject ?: return@mapIndexedNotNull null
                    val subUrl = obj["url"]?.jsonPrimitive?.contentOrNull ?: return@mapIndexedNotNull null
                    val lang = obj["lang"]?.jsonPrimitive?.contentOrNull ?: "eng"
                    val isBn = lang.equals("ben", true) || lang.equals("bn", true)
                    val isEn = lang.equals("eng", true) || lang.equals("en", true)
                    if (!isBn && !isEn) return@mapIndexedNotNull null
                    AvailableSubtitleTrack(
                        id = "os-$idx",
                        url = subUrl,
                        lang = lang,
                        label = if (isBn) "Bengali (OpenSubtitles)" else "English → বাংলা",
                        releaseName = obj["id"]?.jsonPrimitive?.contentOrNull ?: "OpenSubtitles",
                        isBanglaNative = isBn
                    )
                }
                val bnTracks = all.filter { it.isBanglaNative }.take(3)
                val enTracks = all.filter { !it.isBanglaNative }.take(4)
                bnTracks + enTracks
            }
        }.getOrDefault(emptyList())
    }

    private fun translateBatchToBangla(lines: List<String>): List<String> {
        if (lines.isEmpty()) return emptyList()
        val results = MutableList(lines.size) { "" }
        val uncached = ArrayList<Pair<Int, String>>()

        lines.forEachIndexed { idx, raw ->
            val clean = raw.trim()
            val cached = lineTranslationCache[clean]
            if (cached != null) results[idx] = cached
            else if (clean.isNotBlank()) uncached.add(idx to clean)
        }
        if (uncached.isEmpty()) return results

        val chunkSize = 18
        for (chunk in uncached.chunked(chunkSize)) {
            val numbered = chunk.mapIndexed { localIdx, pair -> "[[$localIdx]] ${pair.second.replace("\n", " ")}" }
                .joinToString("\n")
            val translatedBlock = runCatching {
                val url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=bn&dt=t&q=${
                    URLEncoder.encode(numbered, "UTF-8")
                }"
                val req = Request.Builder().url(url).header("User-Agent", NetworkProviders.USER_AGENT).build()
                NetworkProviders.okHttpClient.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) return@use ""
                    val arr = NetworkProviders.json.parseToJsonElement(res.body?.string().orEmpty()).jsonArray
                    val sentences = arr.firstOrNull() as? JsonArray ?: return@use ""
                    sentences.mapNotNull { (it as? JsonArray)?.firstOrNull()?.jsonPrimitive?.contentOrNull }
                        .joinToString("")
                }
            }.getOrDefault("")

            if (translatedBlock.isNotBlank()) {
                val pattern = Regex("""\[\[(\d+)]]\s*([^\[]*)""")
                val matchedMap = HashMap<Int, String>()
                for (m in pattern.findAll(translatedBlock)) {
                    val localIdx = m.groupValues[1].toIntOrNull() ?: continue
                    val bnText = m.groupValues[2].trim()
                    if (bnText.isNotBlank()) matchedMap[localIdx] = bnText
                }
                chunk.forEachIndexed { localIdx, (origIdx, origText) ->
                    val bn = matchedMap[localIdx]
                    if (!bn.isNullOrBlank()) {
                        results[origIdx] = bn
                        lineTranslationCache[origText] = bn
                    } else {
                        results[origIdx] = origText
                    }
                }
            }
        }
        return results
    }

    private fun parseSrtOrVtt(rawText: String): List<SubtitleCue> {
        val text = rawText.replace("\r\n", "\n").replace("\r", "\n").removePrefix("\uFEFF")
        val blocks = text.split(Regex("""\n{2,}"""))
        val cues = ArrayList<SubtitleCue>()
        val timeLineRx = Regex("""(\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}\s*-->\s*(\d{1,2}:)?\d{2}:\d{2}[.,]\d{3}""")

        for (block in blocks) {
            val lines = block.lines().map { it.trim() }.filter { it.isNotBlank() }
            val timeIdx = lines.indexOfFirst { timeLineRx.containsMatchIn(it) }
            if (timeIdx < 0) continue

            val parts = lines[timeIdx].split("-->")
            if (parts.size < 2) continue
            val startMs = parseTimestampMs(parts[0])
            val endMs = parseTimestampMs(parts[1].substringBefore(" "))
            if (endMs <= startMs) continue

            val bodyLines = lines.drop(timeIdx + 1)
                .map { it.replace(Regex("<[^>]+>"), "").trim() }
                .filter { it.isNotBlank() }
            val dialogue = bodyLines.joinToString(" ")
                .replace(Regex("""\[[^\]]*]|\([^)]*\)|♪+"""), "")
                .replace(Regex("""\s{2,}"""), " ")
                .trim()
            if (dialogue.isBlank()) continue

            cues.add(SubtitleCue(startMs = startMs, endMs = endMs, text = dialogue, originalText = dialogue))
        }
        return cues
    }

    private fun parseTimestampMs(raw: String): Long {
        val clean = raw.trim().replace(",", ".")
        val parts = clean.split(":")
        return when (parts.size) {
            3 -> {
                val h = parts[0].toLongOrNull() ?: 0L
                val m = parts[1].toLongOrNull() ?: 0L
                val sMs = (parts[2].toDoubleOrNull() ?: 0.0) * 1000.0
                (h * 3600_000L) + (m * 60_000L) + sMs.toLong()
            }
            2 -> {
                val m = parts[0].toLongOrNull() ?: 0L
                val sMs = (parts[1].toDoubleOrNull() ?: 0.0) * 1000.0
                (m * 60_000L) + sMs.toLong()
            }
            else -> 0L
        }
    }

    private fun cleanTitleForSearch(rawTitle: String): Pair<String, String?> {
        val year = Regex("""\b(19[5-9]\d|20[0-2]\d)\b""").find(rawTitle)?.groupValues?.getOrNull(1)
        val clean = rawTitle
            .replace(Regex("""\[.*?]|\(.*?\)|\{.*?}"""), " ")
            .replace(Regex("""\b(?:19[5-9]\d|20[0-2]\d)\b"""), " ")
            .replace(Regex("""\b(?:S\d+(?:E\d+)?|Season\s*\d+|Ep(?:isode)?\s*\d+|Full\s*HD|1080p|720p|480p|4K|WEB-?DL|Hindi|Bangla|Bengali|Dual\s*Audio|Multi\s*Audio|Dubbed)\b""", RegexOption.IGNORE_CASE), " ")
            .replace(Regex("""\s{2,}"""), " ")
            .trim()
        return (clean.ifBlank { rawTitle.take(30) }) to year
    }

    private fun SubtitleCue.keepBangla(): Boolean =
        text.any { it in '\u0980'..'\u09FF' }
}
