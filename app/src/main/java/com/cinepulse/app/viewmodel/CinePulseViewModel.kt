package com.cinepulse.app.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cinepulse.app.CinePulseApp
import com.cinepulse.app.data.CategoriesData
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.AudioFilter
import com.cinepulse.app.model.AutoSubtitleResult
import com.cinepulse.app.model.CategoryOption
import com.cinepulse.app.model.EpisodeItem
import com.cinepulse.app.model.MainTab
import com.cinepulse.app.model.MovieBoxHomePayload
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.MovieDetailData
import com.cinepulse.app.model.NodeHealthResult
import com.cinepulse.app.model.QualityFilter
import com.cinepulse.app.model.SearchTabFilter
import com.cinepulse.app.model.SortOption
import com.cinepulse.app.model.SourceFilter
import com.cinepulse.app.model.UserMovieRequest
import com.cinepulse.app.model.WatchProgressItem
import com.cinepulse.app.model.WatchlistFolder
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class BrowseUiState(
    val activeTab: MainTab = MainTab.BROWSE,
    val activeCategory: CategoryOption = CategoriesData.ALL_CATEGORIES.first(),
    val page: Int = 1,
    val maxPage: Int = 520,
    val sourceFilter: SourceFilter = SourceFilter.ALL,
    val audioFilter: AudioFilter = AudioFilter.ALL,
    val qualityFilter: QualityFilter = QualityFilter.ALL,
    val sortOption: SortOption = SortOption.HOT_HYPE,
    val loadingCatalog: Boolean = true,
    val isOfflineFallback: Boolean = false,
    val rawItems: List<MovieCardItem> = CategoriesData.TOP_10_THIS_WEEK_ITEMS,
    val filteredItems: List<MovieCardItem> = CategoriesData.TOP_10_THIS_WEEK_ITEMS,
    val homePayload: MovieBoxHomePayload? = null,
    val movieLinkBdHomeItems: List<MovieCardItem> = emptyList(),
    val heroSlides: List<MovieCardItem> = CategoriesData.TOP_10_THIS_WEEK_ITEMS.take(6),
    val top10Items: List<MovieCardItem> = CategoriesData.TOP_10_THIS_WEEK_ITEMS,
    val snackbarMessage: String? = null
)

data class SearchUiState(
    val isSearchActive: Boolean = false,
    val query: String = "",
    val submittedQuery: String = "",
    val searchTab: SearchTabFilter = SearchTabFilter.ALL,
    val suggestions: List<MovieCardItem> = emptyList(),
    val movieBoxResults: List<MovieCardItem> = emptyList(),
    val movieLinkBdResults: List<MovieCardItem> = emptyList(),
    val hotSearchKeywords: List<String> = emptyList(),
    val loadingSuggestions: Boolean = false
)

data class PlayerDetailUiState(
    val selectedMovie: MovieCardItem? = null,
    val detailData: MovieDetailData? = null,
    val loadingDetail: Boolean = false,
    val resolvingEpisode: Boolean = false,
    val episodes: List<EpisodeItem> = emptyList(),
    val activeEpisodeIdx: Int = 0,
    val activeSourceIdx: Int = 0,
    val showDetailModal: Boolean = false,
    val isMiniPlayer: Boolean = false,
    val isFullscreen: Boolean = false,
    val resumeSeekSeconds: Long = 0L,
    val subtitlesEnabled: Boolean = true,
    val subtitleResult: AutoSubtitleResult? = null,
    val subtitleLoading: Boolean = false,
    val autoNextEpisode: Boolean = true,
    val brokenReportSent: Boolean = false
)

data class RequestsAndHealthUiState(
    val showSheet: Boolean = false,
    val initialTab: Int = 0, // 0 = 24h uploads, 1 = request/mirror check
    val siteFilter: String = "ALL", // ALL, MOVIEBOX, MOVIELINKBD
    val uploads24h: List<MovieCardItem> = emptyList(),
    val loadingUploads24h: Boolean = false,
    val nodeHealthResults: List<NodeHealthResult> = emptyList(),
    val checkingHealth: Boolean = false
)

class CinePulseViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CinePulseApp
    private val repo = app.catalogRepository
    private val localRepo = app.localRepository
    private val subtitleEngine = app.subtitleEngine

    private val _browseState = MutableStateFlow(BrowseUiState())
    val browseState: StateFlow<BrowseUiState> = _browseState.asStateFlow()

    private val _searchState = MutableStateFlow(SearchUiState())
    val searchState: StateFlow<SearchUiState> = _searchState.asStateFlow()

    private val _detailState = MutableStateFlow(PlayerDetailUiState())
    val detailState: StateFlow<PlayerDetailUiState> = _detailState.asStateFlow()

    private val _requestsState = MutableStateFlow(RequestsAndHealthUiState())
    val requestsState: StateFlow<RequestsAndHealthUiState> = _requestsState.asStateFlow()

    private val _activeWatchlistFolderFilter = MutableStateFlow("all")
    val activeWatchlistFolderFilter: StateFlow<String> = _activeWatchlistFolderFilter.asStateFlow()

    val watchlist: StateFlow<List<MovieCardItem>> = localRepo.watchlist
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val continueWatching: StateFlow<List<WatchProgressItem>> = localRepo.continueWatching
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val movieRequests: StateFlow<List<UserMovieRequest>> = localRepo.movieRequests
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val recentSearches: StateFlow<List<String>> = localRepo.recentSearches
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val bookedReleaseIds: StateFlow<Set<String>> = localRepo.bookedReleaseIds
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptySet())

    val filteredWatchlist: StateFlow<List<MovieCardItem>> = combine(
        watchlist,
        _activeWatchlistFolderFilter
    ) { items, folder ->
        if (folder == "all") items
        else items.filter { (it.folder ?: WatchlistFolder.FAVORITES.id) == folder }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private var catalogJob: Job? = null
    private var suggestJob: Job? = null
    private var subtitleJob: Job? = null
    private var detailJob: Job? = null

    init {
        loadHomeAndInitialCatalog()
    }

    private fun loadHomeAndInitialCatalog() {
        viewModelScope.launch {
            val instant = repo.getInstantSnapshot("/", 1)
            if (instant.isNotEmpty()) {
                val slides = instant.filter { !it.poster.isNullOrBlank() }.take(8)
                _browseState.update { state ->
                    state.copy(
                        rawItems = instant,
                        filteredItems = applyFiltersAndSort(instant, state),
                        heroSlides = slides.ifEmpty { state.heroSlides }
                    )
                }
            }
        }
        viewModelScope.launch {
            val home = runCatching { repo.fetchHomePayload() }.getOrNull()
            if (home != null) {
                // Exact 1:1 MovieBox Home Slideshow (never mixed with MovieLinkBD)
                val mbSlides = home.banners
                    .filter { (it.previewImage ?: it.poster).isNotBlank() }
                    .distinctBy { it.path }
                    .take(12)
                _browseState.update {
                    it.copy(
                        homePayload = home,
                        heroSlides = mbSlides.ifEmpty { it.heroSlides }
                    )
                }
            }
        }
        viewModelScope.launch {
            val mlbdLatest = runCatching { repo.fetchMovieLinkBdHomeLatest() }.getOrDefault(emptyList())
            if (mlbdLatest.isNotEmpty()) {
                _browseState.update { it.copy(movieLinkBdHomeItems = mlbdLatest) }
            }
        }
        viewModelScope.launch {
            val hotKeywords = runCatching { repo.fetchHotSearchKeywords() }.getOrDefault(emptyList())
            if (hotKeywords.isNotEmpty()) {
                _searchState.update { it.copy(hotSearchKeywords = hotKeywords.take(14)) }
            }
        }
        loadCatalog(CategoriesData.ALL_CATEGORIES.first(), page = 1, query = "", forceRefresh = false)
    }

    fun selectMainTab(tab: MainTab) {
        _browseState.update { it.copy(activeTab = tab) }
        if (tab != MainTab.BROWSE) {
            _searchState.update { it.copy(isSearchActive = false) }
        }
    }

    fun selectCategory(category: CategoryOption) {
        _searchState.update { it.copy(isSearchActive = false, query = "", submittedQuery = "") }
        _browseState.update {
            it.copy(
                activeTab = MainTab.BROWSE,
                activeCategory = category,
                page = 1,
                sourceFilter = SourceFilter.ALL,
                audioFilter = AudioFilter.ALL,
                qualityFilter = QualityFilter.ALL
            )
        }
        loadCatalog(category, page = 1, query = "", forceRefresh = false)
    }

    fun selectCategoryByPath(path: String) {
        selectCategory(CategoriesData.findCategory(path))
    }

    fun changePage(newPage: Int) {
        val current = _browseState.value
        val clamped = newPage.coerceIn(1, current.maxPage.coerceAtLeast(1))
        if (clamped == current.page) return
        _browseState.update { it.copy(page = clamped) }
        loadCatalog(
            category = current.activeCategory,
            page = clamped,
            query = _searchState.value.submittedQuery,
            forceRefresh = false
        )
    }

    fun refreshCurrentCatalog() {
        val b = _browseState.value
        loadCatalog(
            category = b.activeCategory,
            page = b.page,
            query = _searchState.value.submittedQuery,
            forceRefresh = true
        )
    }

    fun updateSourceFilter(filter: SourceFilter) {
        _browseState.update { state ->
            val updated = state.copy(sourceFilter = filter)
            updated.copy(filteredItems = applyFiltersAndSort(updated.rawItems, updated))
        }
    }

    fun updateAudioFilter(filter: AudioFilter) {
        _browseState.update { state ->
            val updated = state.copy(audioFilter = filter)
            updated.copy(filteredItems = applyFiltersAndSort(updated.rawItems, updated))
        }
    }

    fun updateQualityFilter(filter: QualityFilter) {
        _browseState.update { state ->
            val updated = state.copy(qualityFilter = filter)
            updated.copy(filteredItems = applyFiltersAndSort(updated.rawItems, updated))
        }
    }

    fun updateSortOption(option: SortOption) {
        _browseState.update { state ->
            val updated = state.copy(sortOption = option)
            updated.copy(filteredItems = applyFiltersAndSort(updated.rawItems, updated))
        }
    }

    fun resetFilters() {
        _browseState.update { state ->
            val updated = state.copy(
                sourceFilter = SourceFilter.ALL,
                audioFilter = AudioFilter.ALL,
                qualityFilter = QualityFilter.ALL,
                sortOption = SortOption.HOT_HYPE
            )
            updated.copy(filteredItems = applyFiltersAndSort(updated.rawItems, updated))
        }
    }

    private fun loadCatalog(
        category: CategoryOption,
        page: Int,
        query: String,
        forceRefresh: Boolean
    ) {
        catalogJob?.cancel()
        catalogJob = viewModelScope.launch {
            _browseState.update { it.copy(loadingCatalog = true) }
            if (query.isBlank()) {
                val snap = repo.getInstantSnapshot(category.path, page)
                if (snap.isNotEmpty()) {
                    _browseState.update { state ->
                        val updated = state.copy(rawItems = snap)
                        updated.copy(filteredItems = applyFiltersAndSort(snap, updated))
                    }
                }
            }

            val result = runCatching {
                repo.fetchCatalogDualSource(
                    path = category.path,
                    page = page,
                    query = query,
                    forceRefresh = forceRefresh
                )
            }
            result.onSuccess { (items, maxPage) ->
                val finalItems = items.ifEmpty {
                    if (query.isBlank() && category.path == "/") CategoriesData.TOP_10_THIS_WEEK_ITEMS
                    else emptyList()
                }
                _browseState.update { state ->
                    val mbBanners = state.homePayload?.banners.orEmpty()
                        .filter { (it.previewImage ?: it.poster).isNotBlank() }
                        .distinctBy { it.path }
                        .take(12)
                    val slides = if (category.path == "/" && page == 1 && query.isBlank()) {
                        if (mbBanners.isNotEmpty()) mbBanners
                        else finalItems.filter { it.poster.isNotBlank() }.distinctBy { it.path }.take(8)
                    } else state.heroSlides
                    val updated = state.copy(
                        loadingCatalog = false,
                        isOfflineFallback = finalItems.isEmpty(),
                        rawItems = finalItems,
                        maxPage = maxPage.coerceAtLeast(1),
                        heroSlides = slides.ifEmpty { state.heroSlides }
                    )
                    updated.copy(filteredItems = applyFiltersAndSort(finalItems, updated))
                }
            }.onFailure {
                _browseState.update { it.copy(loadingCatalog = false, isOfflineFallback = true) }
            }
        }
    }

    private fun applyFiltersAndSort(items: List<MovieCardItem>, state: BrowseUiState): List<MovieCardItem> {
        var list = items
        when (state.sourceFilter) {
            SourceFilter.MOVIEBOX -> list = list.filter { CinemaUtils.isMovieBoxPath(it.path) }
            SourceFilter.MOVIELINKBD -> list = list.filter { !CinemaUtils.isMovieBoxPath(it.path) }
            SourceFilter.ALL -> Unit
        }
        when (state.audioFilter) {
            AudioFilter.BANGLA -> list = list.filter {
                val hay = "${it.language} ${it.title}".uppercase()
                hay.contains("BANGLA") || hay.contains("BENGALI")
            }
            AudioFilter.HINDI -> list = list.filter {
                val hay = "${it.language} ${it.title}".uppercase()
                hay.contains("HINDI")
            }
            AudioFilter.DUAL -> list = list.filter {
                val hay = "${it.language} ${it.title}".uppercase()
                hay.contains("DUAL") || hay.contains("MULTI")
            }
            AudioFilter.SUB -> list = list.filter {
                val hay = "${it.language} ${it.title} ${it.typeBadge}".uppercase()
                hay.contains("SUB") || hay.contains("ANIME") || hay.contains("JAP") || hay.contains("KOR")
            }
            AudioFilter.ALL -> Unit
        }
        when (state.qualityFilter) {
            QualityFilter.UHD_4K -> list = list.filter {
                "${it.quality} ${it.title}".contains(Regex("4K|2160", RegexOption.IGNORE_CASE))
            }
            QualityFilter.FHD_1080 -> list = list.filter {
                "${it.quality} ${it.title}".contains(Regex("1080|FULL\\s*HD", RegexOption.IGNORE_CASE))
            }
            QualityFilter.WEBDL -> list = list.filter {
                "${it.quality} ${it.title}".contains(Regex("WEB-?DL|WEBRIP|BLURAY", RegexOption.IGNORE_CASE))
            }
            QualityFilter.HDTC -> list = list.filter {
                "${it.quality} ${it.title}".contains(Regex("HDTC|HDCAM|CAMRIP|HDTS", RegexOption.IGNORE_CASE))
            }
            QualityFilter.ALL -> Unit
        }

        return when (state.sortOption) {
            SortOption.HOT_HYPE -> CinemaUtils.sortItemsByHotAndHype(list)
            SortOption.LATEST -> CinemaUtils.sortItemsByRecentUpload(list)
            SortOption.RATING -> CinemaUtils.sortItemsByHighRating(list)
            SortOption.VIEWS -> list.sortedByDescending { CinemaUtils.parseViewsToNumber(it.views) }
            SortOption.TITLE -> list.sortedBy { it.title.lowercase() }
        }
    }

    // --- Search ---
    fun setSearchActive(active: Boolean) {
        _searchState.update { it.copy(isSearchActive = active) }
        if (active) {
            _browseState.update { it.copy(activeTab = MainTab.BROWSE) }
        }
    }

    fun updateSearchQuery(query: String) {
        _searchState.update { it.copy(query = query) }
        suggestJob?.cancel()
        if (query.trim().length < 2) {
            _searchState.update {
                it.copy(
                    suggestions = emptyList(),
                    movieBoxResults = emptyList(),
                    movieLinkBdResults = emptyList(),
                    loadingSuggestions = false
                )
            }
            return
        }
        suggestJob = viewModelScope.launch {
            delay(280L)
            _searchState.update { it.copy(loadingSuggestions = true) }
            val (mbRes, mlbdRes) = runCatching { repo.searchSeparatedDualSource(query) }
                .getOrDefault(emptyList<MovieCardItem>() to emptyList())
            _searchState.update {
                val filteredMb = filterSearchTabItems(mbRes, it.searchTab)
                val filteredMlbd = filterSearchTabItems(mlbdRes, it.searchTab)
                it.copy(
                    movieBoxResults = filteredMb,
                    movieLinkBdResults = filteredMlbd,
                    suggestions = filteredMb + filteredMlbd,
                    loadingSuggestions = false
                )
            }
        }
    }

    fun submitSearch(rawQuery: String) {
        val clean = rawQuery.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch { localRepo.saveRecentSearch(clean) }
        _searchState.update {
            it.copy(
                isSearchActive = true,
                query = clean,
                submittedQuery = clean,
                loadingSuggestions = true
            )
        }
        _browseState.update { it.copy(activeTab = MainTab.BROWSE, page = 1) }

        suggestJob?.cancel()
        suggestJob = viewModelScope.launch {
            val (mbRes, mlbdRes) = runCatching { repo.searchSeparatedDualSource(clean) }
                .getOrDefault(emptyList<MovieCardItem>() to emptyList())
            _searchState.update {
                val filteredMb = filterSearchTabItems(mbRes, it.searchTab)
                val filteredMlbd = filterSearchTabItems(mlbdRes, it.searchTab)
                it.copy(
                    movieBoxResults = filteredMb,
                    movieLinkBdResults = filteredMlbd,
                    suggestions = filteredMb + filteredMlbd,
                    loadingSuggestions = false
                )
            }
        }
    }

    fun setSearchTabFilter(tab: SearchTabFilter) {
        _searchState.update { it.copy(searchTab = tab) }
        val q = _searchState.value.query.trim()
        if (q.length >= 2) {
            updateSearchQuery(q)
        }
    }

    fun clearRecentSearches() {
        viewModelScope.launch { localRepo.clearRecentSearches() }
    }

    private fun filterSearchTabItems(items: List<MovieCardItem>, tab: SearchTabFilter): List<MovieCardItem> {
        return when (tab) {
            SearchTabFilter.ALL -> items
            SearchTabFilter.MOVIE_SERIES -> items.filter {
                !it.title.contains(Regex("music video|song|ost|short tv|reels", RegexOption.IGNORE_CASE))
            }
            SearchTabFilter.SHORT_TV -> items.filter {
                it.typeBadge.contains("SHORT", true) || it.title.contains(Regex("short|reel|ep", RegexOption.IGNORE_CASE))
            }
            SearchTabFilter.MUSIC -> items.filter {
                it.typeBadge.contains("MUSIC", true) || it.title.contains(Regex("music|song|video|album|ost", RegexOption.IGNORE_CASE))
            }
        }
    }

    // --- Watchlist & Continue Watching ---
    fun setWatchlistFolderFilter(folderId: String) {
        _activeWatchlistFolderFilter.value = folderId
    }

    fun toggleWatchlist(movie: MovieCardItem, folder: WatchlistFolder = WatchlistFolder.FAVORITES) {
        viewModelScope.launch {
            val existing = watchlist.value.firstOrNull { it.path == movie.path }
            localRepo.toggleWatchlist(movie, folder, existing != null)
            val msg = if (existing != null && existing.folder == folder.id) {
                "Watchlist থেকে সরানো হয়েছে"
            } else {
                "${folder.label} ফোল্ডারে সেভ করা হয়েছে"
            }
            showSnackbar(msg)
        }
    }

    fun moveWatchlistFolder(movie: MovieCardItem, folder: WatchlistFolder) {
        viewModelScope.launch {
            localRepo.moveWatchlistFolder(movie, folder)
            showSnackbar("${folder.label} ফোল্ডারে সরানো হয়েছে")
        }
    }

    fun removeFromWatchlist(path: String) {
        viewModelScope.launch { localRepo.removeFromWatchlist(path) }
    }

    fun clearWatchHistory() {
        viewModelScope.launch {
            localRepo.clearWatchHistory()
            showSnackbar("Watch History মুছে ফেলা হয়েছে")
        }
    }

    fun toggleBookedRelease(id: String) {
        viewModelScope.launch {
            val isBooked = bookedReleaseIds.value.contains(id)
            localRepo.toggleBookedRelease(id, isBooked)
            showSnackbar(if (isBooked) "রিমাইন্ডার বাতিল করা হয়েছে" else "রিলিজ অ্যালার্ট বুক করা হয়েছে ✓")
        }
    }

    suspend fun exportBackupJson(): String = localRepo.exportBackupJson()

    fun importBackupJson(rawJson: String) {
        viewModelScope.launch {
            runCatching { localRepo.importBackupJson(rawJson) }
                .onSuccess { count -> showSnackbar("$count টি মুভি রিস্টোর করা হয়েছে ✓") }
                .onFailure { showSnackbar("ব্যাকআপ ফাইল পড়া যায়নি (Invalid JSON)") }
        }
    }

    // --- Movie Detail & Player ---
    fun openMovie(movie: MovieCardItem, resumeAtSeconds: Long = 0L, episodeIndexHint: Int? = null) {
        detailJob?.cancel()
        subtitleJob?.cancel()

        val savedProgress = continueWatching.value.firstOrNull { it.movie.path == movie.path }
        val startSeek = if (resumeAtSeconds > 0L) resumeAtSeconds else (savedProgress?.progressSeconds ?: 0L)

        _detailState.value = PlayerDetailUiState(
            selectedMovie = movie,
            loadingDetail = true,
            showDetailModal = true,
            isMiniPlayer = false,
            resumeSeekSeconds = startSeek,
            subtitlesEnabled = true
        )

        detailJob = viewModelScope.launch {
            val detail = repo.fetchMovieDetail(movie.path, movie.title)
            if (detail == null) {
                _detailState.update { it.copy(loadingDetail = false) }
                return@launch
            }
            val episodes = detail.episodes
            val initialEpIdx = (episodeIndexHint ?: savedProgress?.episodeIdx ?: 0)
                .coerceIn(0, (episodes.size - 1).coerceAtLeast(0))

            _detailState.update {
                it.copy(
                    detailData = detail,
                    loadingDetail = false,
                    episodes = episodes,
                    activeEpisodeIdx = initialEpIdx,
                    activeSourceIdx = 0
                )
            }

            // Record initial watch history entry
            localRepo.recordWatchProgress(
                WatchProgressItem(
                    movie = movie,
                    episodeId = episodes.getOrNull(initialEpIdx)?.id,
                    episodeIdx = initialEpIdx,
                    episodeLabel = episodes.getOrNull(initialEpIdx)?.label,
                    progressSeconds = startSeek
                )
            )

            // Lazy-resolve MovieBox episode streams if empty
            val targetEp = episodes.getOrNull(initialEpIdx)
            if (targetEp != null && targetEp.sources.isEmpty() && CinemaUtils.isMovieBoxPath(movie.path)) {
                resolveEpisodeStreams(initialEpIdx, movie, detail)
            } else {
                triggerAutoBanglaSubtitles()
            }
        }
    }

    fun switchDubOption(path: String) {
        val current = _detailState.value.selectedMovie ?: return
        openMovie(current.copy(path = path, url = path))
    }

    fun selectEpisode(index: Int) {
        val state = _detailState.value
        val movie = state.selectedMovie ?: return
        val detail = state.detailData ?: return
        val ep = state.episodes.getOrNull(index) ?: return

        _detailState.update {
            it.copy(
                activeEpisodeIdx = index,
                activeSourceIdx = 0,
                resumeSeekSeconds = 0L,
                subtitleResult = null
            )
        }

        if (ep.sources.isEmpty() && CinemaUtils.isMovieBoxPath(movie.path)) {
            viewModelScope.launch { resolveEpisodeStreams(index, movie, detail) }
        } else {
            triggerAutoBanglaSubtitles()
        }
    }

    fun selectSource(index: Int) {
        _detailState.update { it.copy(activeSourceIdx = index) }
        triggerAutoBanglaSubtitles()
    }

    private suspend fun resolveEpisodeStreams(
        epIdx: Int,
        movie: MovieCardItem,
        detail: MovieDetailData
    ) {
        val ep = _detailState.value.episodes.getOrNull(epIdx) ?: return
        _detailState.update { it.copy(resolvingEpisode = true) }
        val (sources, dlButtons) = repo.resolveMovieBoxEpisode(
            path = movie.path,
            season = ep.season ?: 1,
            ep = ep.number ?: (epIdx + 1),
            title = detail.title,
            language = detail.language
        )
        _detailState.update { state ->
            val updatedEps = state.episodes.toMutableList()
            if (epIdx in updatedEps.indices && sources.isNotEmpty()) {
                updatedEps[epIdx] = updatedEps[epIdx].copy(sources = sources)
            }
            val updatedDetail = state.detailData?.let { det ->
                if (dlButtons.isNotEmpty()) det.copy(downloadButtons = dlButtons) else det
            }
            state.copy(
                resolvingEpisode = false,
                episodes = updatedEps,
                detailData = updatedDetail,
                activeSourceIdx = 0
            )
        }
        triggerAutoBanglaSubtitles()
    }

    fun triggerAutoBanglaSubtitles() {
        val state = _detailState.value
        val movie = state.selectedMovie ?: return
        val detail = state.detailData
        val ep = state.episodes.getOrNull(state.activeEpisodeIdx)
        val src = ep?.sources?.getOrNull(state.activeSourceIdx)

        subtitleJob?.cancel()
        subtitleJob = viewModelScope.launch {
            _detailState.update { it.copy(subtitleLoading = true) }
            val isSeries = detail?.typeBadge?.contains("SERIES", true) == true ||
                state.episodes.size > 1 || ep?.kind == "episode"
            val result = subtitleEngine.fetchOrGenerateBanglaSubtitles(
                title = detail?.title ?: movie.title,
                isSeries = isSeries,
                season = ep?.season ?: 1,
                episode = ep?.number ?: (state.activeEpisodeIdx + 1),
                moviePath = movie.path,
                streamId = src?.id
            )
            _detailState.update {
                it.copy(subtitleResult = result, subtitleLoading = false)
            }
        }
    }

    fun extendSubtitleTranslationAround(positionMs: Long) {
        val current = _detailState.value.subtitleResult ?: return
        val hasUntranslatedAhead = current.cues.any {
            it.endMs >= positionMs && it.startMs <= positionMs + 180_000L && !it.translated
        }
        if (!hasUntranslatedAhead) return

        viewModelScope.launch {
            val updatedCues = subtitleEngine.translateAroundTime(current.cues, positionMs)
            _detailState.update { state ->
                val sub = state.subtitleResult ?: return@update state
                state.copy(subtitleResult = sub.copy(cues = updatedCues))
            }
        }
    }

    fun toggleSubtitles() {
        _detailState.update { it.copy(subtitlesEnabled = !it.subtitlesEnabled) }
    }

    fun toggleAutoNextEpisode() {
        _detailState.update { it.copy(autoNextEpisode = !it.autoNextEpisode) }
    }

    fun setFullscreen(fullscreen: Boolean) {
        _detailState.update { it.copy(isFullscreen = fullscreen) }
    }

    fun minimizeToMiniPlayer() {
        _detailState.update {
            it.copy(showDetailModal = false, isMiniPlayer = true, isFullscreen = false)
        }
    }

    fun expandMiniPlayer() {
        _detailState.update {
            it.copy(showDetailModal = true, isMiniPlayer = false)
        }
    }

    fun closePlayerAndDetail() {
        subtitleJob?.cancel()
        detailJob?.cancel()
        _detailState.value = PlayerDetailUiState()
    }

    fun savePlaybackProgress(positionSeconds: Long, durationSeconds: Long) {
        val state = _detailState.value
        val movie = state.selectedMovie ?: return
        val ep = state.episodes.getOrNull(state.activeEpisodeIdx)
        val src = ep?.sources?.getOrNull(state.activeSourceIdx)
        viewModelScope.launch {
            localRepo.recordWatchProgress(
                WatchProgressItem(
                    movie = movie,
                    episodeId = ep?.id,
                    episodeIdx = state.activeEpisodeIdx,
                    episodeLabel = ep?.label,
                    quality = src?.quality,
                    audio = src?.audio,
                    updatedAt = System.currentTimeMillis(),
                    progressSeconds = positionSeconds,
                    durationSeconds = durationSeconds
                )
            )
        }
    }

    fun onPlaybackEnded() {
        val state = _detailState.value
        if (!state.autoNextEpisode) return
        val nextIdx = state.activeEpisodeIdx + 1
        if (nextIdx < state.episodes.size) {
            selectEpisode(nextIdx)
        }
    }

    fun reportBrokenLink() {
        val movie = _detailState.value.selectedMovie ?: return
        viewModelScope.launch {
            localRepo.addMovieRequest(
                title = "Broken Link: ${movie.title}",
                type = "BROKEN_REPORT",
                language = movie.language,
                notes = "Path: ${movie.path}"
            )
            _detailState.update { it.copy(brokenReportSent = true) }
            showSnackbar("ব্রোকেন লিংক রিপোর্ট সেভ হয়েছে — দ্রুত ঠিক করা হবে ✓")
        }
    }

    // --- 24h Uploads, Movie Requests & Mirror Health ---
    fun openRequestsAndUploadsSheet(tabIndex: Int = 0) {
        _requestsState.update { it.copy(showSheet = true, initialTab = tabIndex) }
        if (tabIndex == 0 && _requestsState.value.uploads24h.isEmpty()) {
            refresh24hUploads()
        }
        if (tabIndex == 1 && _requestsState.value.nodeHealthResults.isEmpty()) {
            runMirrorHealthCheck()
        }
    }

    fun closeRequestsSheet() {
        _requestsState.update { it.copy(showSheet = false) }
    }

    fun setUploadsSiteFilter(site: String) {
        _requestsState.update { it.copy(siteFilter = site) }
    }

    fun refresh24hUploads() {
        viewModelScope.launch {
            _requestsState.update { it.copy(loadingUploads24h = true) }
            val (items, _) = runCatching {
                repo.fetchCatalogDualSource("/", page = 1, forceRefresh = true)
            }.getOrDefault(emptyList<MovieCardItem>() to 1)
            val combined = CinemaUtils.sortItemsByRecentUpload(
                items + _browseState.value.rawItems + CategoriesData.TOP_10_THIS_WEEK_ITEMS
            )
            val recent = combined.filter { CinemaUtils.isUploadedWithin24Hours(it.timeAgo) }
                .ifEmpty { combined.take(24) }
            _requestsState.update { it.copy(uploads24h = recent, loadingUploads24h = false) }
        }
    }

    fun submitMovieRequest(title: String, type: String, language: String, notes: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            localRepo.addMovieRequest(title, type, language, notes)
            showSnackbar("রিকোয়েস্ট সফলভাবে সাবমিট হয়েছে ✓")
        }
    }

    fun runMirrorHealthCheck() {
        viewModelScope.launch {
            _requestsState.update { it.copy(checkingHealth = true) }
            val results = runCatching { repo.checkAllNodesHealth() }.getOrDefault(emptyList())
            _requestsState.update { it.copy(nodeHealthResults = results, checkingHealth = false) }
        }
    }

    fun showSnackbar(message: String) {
        _browseState.update { it.copy(snackbarMessage = message) }
    }

    fun clearSnackbar() {
        _browseState.update { it.copy(snackbarMessage = null) }
    }
}
