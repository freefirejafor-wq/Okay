package com.cinepulse.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil.compose.AsyncImage
import com.cinepulse.app.data.CategoriesData
import com.cinepulse.app.model.MainTab
import com.cinepulse.app.ui.components.MovieDetailSheet
import com.cinepulse.app.ui.components.MovieRequestSheet
import com.cinepulse.app.ui.screens.BrowseScreen
import com.cinepulse.app.ui.screens.ExploreScreen
import com.cinepulse.app.ui.screens.MeScreen
import com.cinepulse.app.ui.screens.WatchlistScreen
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary
import com.cinepulse.app.viewmodel.CinePulseViewModel

@Composable
fun CinePulseRootScreen(
    viewModel: CinePulseViewModel,
    onVoiceSearchClick: () -> Unit,
    onExportBackupClick: () -> Unit,
    onImportBackupClick: () -> Unit,
    onEnterPip: () -> Unit,
    onDownloadFile: (String, String, String?) -> Unit
) {
    val browseState by viewModel.browseState.collectAsStateWithLifecycle()
    val searchState by viewModel.searchState.collectAsStateWithLifecycle()
    val detailState by viewModel.detailState.collectAsStateWithLifecycle()
    val requestsState by viewModel.requestsState.collectAsStateWithLifecycle()
    val watchlist by viewModel.watchlist.collectAsStateWithLifecycle()
    val filteredWatchlist by viewModel.filteredWatchlist.collectAsStateWithLifecycle()
    val continueWatching by viewModel.continueWatching.collectAsStateWithLifecycle()
    val movieRequests by viewModel.movieRequests.collectAsStateWithLifecycle()
    val recentSearches by viewModel.recentSearches.collectAsStateWithLifecycle()
    val bookedReleaseIds by viewModel.bookedReleaseIds.collectAsStateWithLifecycle()
    val activeWatchlistFolder by viewModel.activeWatchlistFolderFilter.collectAsStateWithLifecycle()

    val watchlistPaths = remember(watchlist) { watchlist.map { it.path }.toSet() }
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(browseState.snackbarMessage) {
        val msg = browseState.snackbarMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearSnackbar()
        }
    }

    // System Back navigation between non-home tabs/categories
    if (!detailState.showDetailModal && !requestsState.showSheet && !searchState.isSearchActive) {
        val canReturnHome = browseState.activeTab != MainTab.BROWSE || browseState.activeCategory.path != "/"
        BackHandler(enabled = canReturnHome) {
            if (browseState.activeTab != MainTab.BROWSE) {
                viewModel.selectMainTab(MainTab.BROWSE)
            } else {
                viewModel.selectCategory(CategoriesData.ALL_CATEGORIES.first())
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(ObsidianBg)) {
        Scaffold(
            containerColor = ObsidianBg,
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            bottomBar = {
                if (!detailState.showDetailModal && !requestsState.showSheet) {
                    Column {
                        // Floating Mini-Player Bar
                        if (detailState.isMiniPlayer && detailState.selectedMovie != null) {
                            val miniMovie = detailState.selectedMovie!!
                            Surface(
                                color = CardSurface,
                                shape = RoundedCornerShape(topStart = 14.dp, topEnd = 14.dp),
                                border = BorderStroke(1.dp, SubtleBorder),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { viewModel.expandMiniPlayer() }
                                    .testTag("mini_player_bar")
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                ) {
                                    AsyncImage(
                                        model = miniMovie.poster,
                                        contentDescription = miniMovie.title,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .size(width = 46.dp, height = 34.dp)
                                            .clip(RoundedCornerShape(6.dp))
                                    )
                                    Spacer(Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = miniMovie.title,
                                            color = TextPrimary,
                                            fontSize = 12.5.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = "Tap to resume player",
                                            color = EmeraldMint,
                                            fontSize = 10.5.sp
                                        )
                                    }
                                    IconButton(onClick = { viewModel.expandMiniPlayer() }) {
                                        Icon(Icons.Rounded.PlayArrow, contentDescription = "Expand", tint = EmeraldMint)
                                    }
                                    IconButton(onClick = { viewModel.closePlayerAndDetail() }) {
                                        Icon(Icons.Rounded.Close, contentDescription = "Dismiss", tint = TextSecondary)
                                    }
                                }
                            }
                        }

                        CinePulseBottomBar(
                            activeTab = browseState.activeTab,
                            isAdultActive = browseState.activeCategory.path == "/adult18plus" && browseState.activeTab == MainTab.BROWSE,
                            watchlistCount = watchlist.size,
                            onSelectTab = viewModel::selectMainTab,
                            onOpenAdultZone = { viewModel.selectCategoryByPath("/adult18plus") }
                        )
                    }
                }
            }
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .statusBarsPadding()
                    .padding(bottom = innerPadding.calculateBottomPadding())
            ) {
                when (browseState.activeTab) {
                    MainTab.BROWSE -> BrowseScreen(
                        browseState = browseState,
                        searchState = searchState,
                        watchlistPaths = watchlistPaths,
                        recentSearches = recentSearches,
                        bookedReleaseIds = bookedReleaseIds,
                        onSearchActiveChange = viewModel::setSearchActive,
                        onSearchQueryChange = viewModel::updateSearchQuery,
                        onSearchSubmit = viewModel::submitSearch,
                        onSearchTabChange = viewModel::setSearchTabFilter,
                        onClearRecentSearches = viewModel::clearRecentSearches,
                        onVoiceSearchClick = onVoiceSearchClick,
                        onSelectCategory = viewModel::selectCategory,
                        onSelectCategoryPath = viewModel::selectCategoryByPath,
                        onChangePage = viewModel::changePage,
                        onRefresh = viewModel::refreshCurrentCatalog,
                        onSourceFilterChange = viewModel::updateSourceFilter,
                        onAudioFilterChange = viewModel::updateAudioFilter,
                        onQualityFilterChange = viewModel::updateQualityFilter,
                        onSortChange = viewModel::updateSortOption,
                        onResetFilters = viewModel::resetFilters,
                        onOpenMovie = { viewModel.openMovie(it) },
                        onToggleWatchlist = { viewModel.toggleWatchlist(it) },
                        onToggleBookedRelease = viewModel::toggleBookedRelease,
                        onOpenNotificationsSheet = { viewModel.openRequestsAndUploadsSheet(0) }
                    )

                    MainTab.CATEGORIES -> ExploreScreen(
                        activeCategoryPath = browseState.activeCategory.path,
                        onSelectCategory = viewModel::selectCategory,
                        onSelectCategoryPath = viewModel::selectCategoryByPath
                    )

                    MainTab.WATCHLIST -> WatchlistScreen(
                        watchlist = watchlist,
                        filteredWatchlist = filteredWatchlist,
                        continueWatching = continueWatching,
                        activeFolderFilter = activeWatchlistFolder,
                        onFolderFilterChange = viewModel::setWatchlistFolderFilter,
                        onOpenMovie = { m, sec, ep -> viewModel.openMovie(m, sec, ep) },
                        onToggleWatchlist = { viewModel.toggleWatchlist(it) },
                        onClearHistory = viewModel::clearWatchHistory,
                        onExportBackupClick = onExportBackupClick,
                        onImportBackupClick = onImportBackupClick
                    )

                    MainTab.ME -> MeScreen(
                        watchlistCount = watchlist.size,
                        historyCount = continueWatching.size,
                        requestsCount = movieRequests.size,
                        onOpenWatchlistTab = { viewModel.selectMainTab(MainTab.WATCHLIST) },
                        onOpen24hUploads = { viewModel.openRequestsAndUploadsSheet(0) },
                        onOpenMirrorAndRequestSheet = { viewModel.openRequestsAndUploadsSheet(1) },
                        onExportBackup = onExportBackupClick,
                        onImportBackup = onImportBackupClick
                    )
                }
            }
        }

        // Fullscreen / Modal Detail & Video Player Overlay
        if (detailState.showDetailModal && detailState.selectedMovie != null) {
            val savedMovie = watchlist.firstOrNull { it.path == detailState.selectedMovie?.path }
            MovieDetailSheet(
                state = detailState,
                isInWatchlist = savedMovie != null,
                savedFolder = savedMovie?.folder,
                onMinimizeToMiniPlayer = viewModel::minimizeToMiniPlayer,
                onClose = viewModel::closePlayerAndDetail,
                onToggleFullscreen = { viewModel.setFullscreen(!detailState.isFullscreen) },
                onEnterPip = onEnterPip,
                onSelectEpisode = viewModel::selectEpisode,
                onSelectSource = viewModel::selectSource,
                onSwitchDub = viewModel::switchDubOption,
                onToggleWatchlist = { movie, folder -> viewModel.toggleWatchlist(movie, folder) },
                onToggleSubtitles = viewModel::toggleSubtitles,
                onToggleAutoNext = viewModel::toggleAutoNextEpisode,
                onExtendSubtitleTranslation = viewModel::extendSubtitleTranslationAround,
                onProgressUpdate = viewModel::savePlaybackProgress,
                onPlaybackEnded = viewModel::onPlaybackEnded,
                onReportBroken = viewModel::reportBrokenLink,
                onDownloadFile = onDownloadFile,
                onSearchCast = { actorName ->
                    viewModel.minimizeToMiniPlayer()
                    viewModel.submitSearch(actorName)
                },
                onOpenRelatedMovie = { rel -> viewModel.openMovie(rel) }
            )
        }

        // 24h Uploads & Movie Request + Mirror Health Overlay
        if (requestsState.showSheet) {
            MovieRequestSheet(
                state = requestsState,
                requests = movieRequests,
                onClose = viewModel::closeRequestsSheet,
                onSiteFilterChange = viewModel::setUploadsSiteFilter,
                onRefresh24h = viewModel::refresh24hUploads,
                onOpenMovie = { movie ->
                    viewModel.closeRequestsSheet()
                    viewModel.openMovie(movie)
                },
                onSubmitRequest = viewModel::submitMovieRequest,
                onCheckMirrorHealth = viewModel::runMirrorHealthCheck
            )
        }
    }
}

@Composable
private fun CinePulseBottomBar(
    activeTab: MainTab,
    isAdultActive: Boolean,
    watchlistCount: Int,
    onSelectTab: (MainTab) -> Unit,
    onOpenAdultZone: () -> Unit
) {
    Surface(
        color = Color(0xFF101319),
        border = BorderStroke(1.dp, SubtleBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceAround,
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .height(64.dp)
                .padding(horizontal = 4.dp)
        ) {
            BottomNavButton(
                icon = Icons.Rounded.Home,
                label = "Home",
                selected = activeTab == MainTab.BROWSE && !isAdultActive,
                badge = null,
                onClick = { onSelectTab(MainTab.BROWSE) },
                testTag = "bottom_nav_home"
            )
            BottomNavButton(
                icon = Icons.Rounded.Explore,
                label = "Explore",
                selected = activeTab == MainTab.CATEGORIES,
                badge = "HOT",
                onClick = { onSelectTab(MainTab.CATEGORIES) },
                testTag = "bottom_nav_explore"
            )

            // Center Elevated 18+ Hub Button
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .offset(y = (-6).dp)
                    .clickable(onClick = onOpenAdultZone)
                    .testTag("bottom_nav_adult18")
            ) {
                Surface(
                    color = if (isAdultActive) CrimsonPrimary else Color(0xFF991B1B),
                    shape = CircleShape,
                    border = BorderStroke(2.dp, Color(0xFF0C0E12)),
                    shadowElevation = 6.dp,
                    modifier = Modifier.size(46.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(
                            text = "18+",
                            color = Color.White,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                }
                Text(
                    text = "18+ Hub",
                    color = if (isAdultActive) CrimsonPrimary else TextSecondary,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            BottomNavButton(
                icon = Icons.Rounded.Bookmark,
                label = "Saved",
                selected = activeTab == MainTab.WATCHLIST,
                badge = if (watchlistCount > 0) watchlistCount.toString() else null,
                onClick = { onSelectTab(MainTab.WATCHLIST) },
                testTag = "bottom_nav_watchlist"
            )
            BottomNavButton(
                icon = Icons.Rounded.Person,
                label = "Me",
                selected = activeTab == MainTab.ME,
                badge = null,
                onClick = { onSelectTab(MainTab.ME) },
                testTag = "bottom_nav_me"
            )
        }
    }
}

@Composable
private fun BottomNavButton(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    badge: String?,
    onClick: () -> Unit,
    testTag: String
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
        modifier = Modifier
            .size(width = 62.dp, height = 54.dp)
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Box {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = if (selected) EmeraldMint else TextSecondary,
                modifier = Modifier.size(22.dp)
            )
            if (badge != null) {
                Surface(
                    color = CrimsonPrimary,
                    shape = RoundedCornerShape(6.dp),
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .offset(x = 10.dp, y = (-4).dp)
                ) {
                    Text(
                        text = badge,
                        color = Color.White,
                        fontSize = 8.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp)
                    )
                }
            }
        }
        Spacer(Modifier.height(2.dp))
        Text(
            text = label,
            color = if (selected) EmeraldMint else TextSecondary,
            fontSize = 10.5.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
        )
    }
}
