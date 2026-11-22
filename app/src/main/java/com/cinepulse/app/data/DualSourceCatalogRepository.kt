package com.cinepulse.app.data

import com.cinepulse.app.data.remote.MovieBoxClient
import com.cinepulse.app.data.remote.MovieLinkBdClient
import com.cinepulse.app.data.remote.StaticDbLoader
import com.cinepulse.app.model.DirectDownloadButton
import com.cinepulse.app.model.MovieBoxHomePayload
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.MovieDetailData
import com.cinepulse.app.model.NodeHealthResult
import com.cinepulse.app.model.StreamSource
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import java.util.concurrent.ConcurrentHashMap

class DualSourceCatalogRepository(
    private val staticDb: StaticDbLoader,
    val movieBoxClient: MovieBoxClient,
    val movieLinkBdClient: MovieLinkBdClient
) {
    private data class CachedCatalog(val items: List<MovieCardItem>, val maxPage: Int, val ts: Long)
    private data class CachedDetail(val detail: MovieDetailData, val ts: Long)

    private val catalogCache = ConcurrentHashMap<String, CachedCatalog>()
    private val detailCache = ConcurrentHashMap<String, CachedDetail>()
    @Volatile
    private var cachedHomePayload: MovieBoxHomePayload? = null

    suspend fun getInstantSnapshot(path: String, page: Int): List<MovieCardItem> {
        val cleanBase = if (path == "/") "" else path.trimEnd('/')
        val key = if (page > 1) "$cleanBase/page/$page" else path
        val snap = staticDb.getCatalog(key) ?: staticDb.getCatalog(path)
        if (!snap.isNullOrEmpty()) {
            return if (path == "/" || path == "/hot-dhamaka") CinemaUtils.sortItemsByHotAndHype(snap)
            else CinemaUtils.normalizeMovieCardList(snap)
        }
        return if (path == "/") CinemaUtils.sortItemsByHotAndHype(CategoriesData.TOP_10_THIS_WEEK_ITEMS)
        else emptyList()
    }

    suspend fun fetchHomePayload(): MovieBoxHomePayload? {
        cachedHomePayload?.let { return it }
        val fresh = movieBoxClient.fetchHomePayload()
        if (fresh != null) cachedHomePayload = fresh
        return fresh
    }

    suspend fun fetchCatalogDualSource(
        path: String,
        page: Int,
        query: String = "",
        forceRefresh: Boolean = false
    ): Pair<List<MovieCardItem>, Int> {
        val cacheKey = "$path::p=$page::q=${query.trim()}"
        val now = System.currentTimeMillis()
        if (!forceRefresh) {
            catalogCache[cacheKey]?.let { hit ->
                if (now - hit.ts < 180_000L && hit.items.isNotEmpty()) {
                    return hit.items to hit.maxPage
                }
            }
        }

        val cleanBase = if (path == "/") "" else path.trimEnd('/')
        val snapKey = if (page > 1) "$cleanBase/page/$page" else path
        val snapshot = if (query.isBlank()) staticDb.getCatalog(snapKey) ?: staticDb.getCatalog(path) else null

        val result = coroutineScope {
            val mlbdDeferred = async {
                runCatching { movieLinkBdClient.fetchCatalog(path, page, query) }
                    .getOrDefault(emptyList<MovieCardItem>() to 520)
            }
            val mbDeferred = async {
                runCatching {
                    when {
                        query.isNotBlank() -> movieBoxClient.search(query, page = page, perPage = 30)
                        path == "/" && page == 1 -> {
                            val home = fetchHomePayload()
                            val shelfItems = home?.sections?.flatMap { it.items.take(8) }.orEmpty()
                            (home?.banners.orEmpty() + shelfItems + CategoriesData.TOP_10_THIS_WEEK_ITEMS)
                        }
                        else -> movieBoxClient.fetchCategoryCatalog(path, page)
                    }
                }.getOrDefault(emptyList())
            }

            val (mlbdItems, maxPage) = mlbdDeferred.await()
            val mbItems = mbDeferred.await()

            val localSearchMatches = if (query.isNotBlank()) {
                val low = query.trim().lowercase()
                val roman = CinemaUtils.transliterateClientQuery(query)
                staticDb.getAllCatalogItems().filter { item ->
                    val hay = "${item.title} ${item.language} ${item.sportGenre.orEmpty()}".lowercase()
                    hay.contains(low) || (roman.isNotBlank() && hay.contains(roman))
                }
            } else emptyList()

            val combined = interleaveDualSources(
                mbItems = mbItems,
                mlbdItems = mlbdItems,
                fallbackItems = snapshot.orEmpty() + localSearchMatches
            )

            val sorted = when {
                path == "/" || path == "/hot-dhamaka" -> CinemaUtils.sortItemsByHotAndHype(combined)
                path == "/new-uploads" || path == "/new-releases" -> CinemaUtils.sortItemsByRecentUpload(combined)
                else -> CinemaUtils.normalizeMovieCardList(combined)
            }
            sorted to maxPage
        }

        if (result.first.isNotEmpty()) {
            catalogCache[cacheKey] = CachedCatalog(result.first, result.second, System.currentTimeMillis())
        }
        return result
    }

    suspend fun fetchHotSearchKeywords(): List<String> =
        runCatching { movieBoxClient.fetchEveryoneSearchKeywords() }.getOrDefault(emptyList())

    suspend fun fetchMovieLinkBdHomeLatest(): List<MovieCardItem> {
        val live = runCatching { movieLinkBdClient.fetchCatalog("/", 1, "").first }
            .getOrDefault(emptyList())
            .filter { !CinemaUtils.isMovieBoxPath(it.path) }
        if (live.isNotEmpty()) return CinemaUtils.normalizeMovieCardList(live)
        val snap = staticDb.getCatalog("/").orEmpty().filter { !CinemaUtils.isMovieBoxPath(it.path) }
        return CinemaUtils.normalizeMovieCardList(snap)
    }

    suspend fun searchSeparatedDualSource(query: String): Pair<List<MovieCardItem>, List<MovieCardItem>> {
        val q = query.trim()
        if (q.isEmpty()) return emptyList<MovieCardItem>() to emptyList()
        val roman = CinemaUtils.transliterateClientQuery(q)

        return coroutineScope {
            val mbDeferred = async {
                runCatching { movieBoxClient.search(q, 1, 30) }
                    .getOrDefault(emptyList())
                    .filter { CinemaUtils.isMovieBoxPath(it.path) }
            }
            val mlbdDeferred = async {
                runCatching { movieLinkBdClient.fetchCatalog("/", 1, q).first }
                    .getOrDefault(emptyList())
                    .filter { !CinemaUtils.isMovieBoxPath(it.path) }
            }
            val localDeferred = async {
                val low = q.lowercase()
                (staticDb.getAllCatalogItems() + CategoriesData.TOP_10_THIS_WEEK_ITEMS).filter { item ->
                    val hay = "${item.title} ${item.language} ${item.sportGenre.orEmpty()}".lowercase()
                    hay.contains(low) || (roman.isNotBlank() && hay.contains(roman))
                }
            }

            val mbLive = mbDeferred.await()
            val mlbdLive = mlbdDeferred.await()
            val localAll = localDeferred.await()

            val pureMb = CinemaUtils.normalizeMovieCardList(
                CinemaUtils.deduplicateMovieCards(
                    mbLive + localAll.filter { CinemaUtils.isMovieBoxPath(it.path) }
                )
            ).take(36)

            val pureMlbd = CinemaUtils.normalizeMovieCardList(
                CinemaUtils.deduplicateMovieCards(
                    mlbdLive + localAll.filter { !CinemaUtils.isMovieBoxPath(it.path) }
                )
            ).take(36)

            pureMb to pureMlbd
        }
    }

    suspend fun searchSuggestDualSource(query: String): List<MovieCardItem> {
        val (mbItems, mlbdItems) = searchSeparatedDualSource(query)
        return (mbItems + mlbdItems).take(60)
    }

    suspend fun fetchMovieDetail(path: String, title: String): MovieDetailData? {
        val now = System.currentTimeMillis()
        val isMb = CinemaUtils.isMovieBoxPath(path)
        detailCache[path]?.let { hit ->
            if (now - hit.ts < 120_000L && hit.detail.episodes.isNotEmpty()) {
                return hit.detail
            }
        }

        val liveDetail = if (isMb) {
            movieBoxClient.fetchDetail(path)
        } else {
            movieLinkBdClient.fetchDetail(path, title)
        }

        if (liveDetail != null && (liveDetail.episodes.isNotEmpty() || liveDetail.downloadButtons.isNotEmpty())) {
            val withSeasons = attachRelatedSeasons(liveDetail, path, title)
            detailCache[path] = CachedDetail(withSeasons, System.currentTimeMillis())
            return withSeasons
        }

        // Strict source isolation: never fall back across MovieBox <-> MovieLinkBD
        val fallback = staticDb.findDetail(path, title)
        if (fallback != null && CinemaUtils.isMovieBoxPath(fallback.url) == isMb) {
            return attachRelatedSeasons(fallback, path, title)
        }
        return liveDetail
    }

    suspend fun resolveMovieBoxEpisode(
        path: String,
        season: Int,
        ep: Int,
        title: String,
        language: String
    ): Pair<List<StreamSource>, List<DirectDownloadButton>> {
        if (!path.startsWith("/mb/")) return emptyList<StreamSource>() to emptyList()
        val parts = path.removePrefix("/mb/").split("/").filter { it.isNotBlank() }
        val subjectId = parts.getOrNull(0) ?: return emptyList<StreamSource>() to emptyList()
        val slug = parts.getOrNull(1) ?: "movie"
        return movieBoxClient.resolveEpisodeStreams(subjectId, slug, season, ep, title, language)
    }

    suspend fun checkAllNodesHealth(): List<NodeHealthResult> = coroutineScope {
        val mbPing = async { movieBoxClient.pingHealth() }
        val mlbdPings = async { movieLinkBdClient.pingMirrors() }
        listOf(mbPing.await()) + mlbdPings.await()
    }

    private suspend fun attachRelatedSeasons(detail: MovieDetailData, rawPath: String, rawTitle: String): MovieDetailData {
        val isMb = CinemaUtils.isMovieBoxPath(rawPath)
        val cleanedExisting = detail.relatedSeasons.filter { CinemaUtils.isMovieBoxPath(it.path) == isMb }
        if (cleanedExisting.isNotEmpty()) {
            return detail.copy(relatedSeasons = cleanedExisting)
        }
        val base = CinemaUtils.extractBaseSeriesTitle(rawTitle.ifBlank { detail.title })
        if (base.length < 3) return detail.copy(relatedSeasons = emptyList())
        val baseLow = base.lowercase()
        val matching = staticDb.getAllCatalogItems().filter { item ->
            val sameSource = CinemaUtils.isMovieBoxPath(item.path) == isMb
            val itemBase = CinemaUtils.extractBaseSeriesTitle(item.title).lowercase()
            sameSource && item.path != rawPath &&
                (itemBase == baseLow || item.title.lowercase().startsWith(baseLow) || baseLow.startsWith(itemBase))
        }
        return detail.copy(
            relatedSeasons = if (matching.isNotEmpty()) CinemaUtils.deduplicateMovieCards(matching).take(12) else emptyList()
        )
    }

    private fun interleaveDualSources(
        mbItems: List<MovieCardItem>,
        mlbdItems: List<MovieCardItem>,
        fallbackItems: List<MovieCardItem>
    ): List<MovieCardItem> {
        val out = ArrayList<MovieCardItem>(mbItems.size + mlbdItems.size + fallbackItems.size)
        val maxLen = maxOf(mbItems.size, mlbdItems.size)
        for (i in 0 until maxLen) {
            if (i < mbItems.size) out.add(mbItems[i])
            if (i < mlbdItems.size) out.add(mlbdItems[i])
        }
        out.addAll(fallbackItems)
        return CinemaUtils.deduplicateMovieCards(out)
    }
}
