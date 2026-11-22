package com.cinepulse.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.FilterList
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.cinepulse.app.data.CategoriesData
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.AudioFilter
import com.cinepulse.app.model.CategoryOption
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.QualityFilter
import com.cinepulse.app.model.SearchTabFilter
import com.cinepulse.app.model.SortOption
import com.cinepulse.app.model.SourceFilter
import com.cinepulse.app.ui.components.MoviePosterCard
import com.cinepulse.app.ui.components.SearchResultListItem
import com.cinepulse.app.ui.theme.AmberStar
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.ElevatedSurface
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SearchBarSurface
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary
import com.cinepulse.app.viewmodel.BrowseUiState
import com.cinepulse.app.viewmodel.SearchUiState
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun BrowseScreen(
    browseState: BrowseUiState,
    searchState: SearchUiState,
    watchlistPaths: Set<String>,
    recentSearches: List<String>,
    bookedReleaseIds: Set<String>,
    onSearchActiveChange: (Boolean) -> Unit,
    onSearchQueryChange: (String) -> Unit,
    onSearchSubmit: (String) -> Unit,
    onSearchTabChange: (SearchTabFilter) -> Unit,
    onClearRecentSearches: () -> Unit,
    onVoiceSearchClick: () -> Unit,
    onSelectCategory: (CategoryOption) -> Unit,
    onSelectCategoryPath: (String) -> Unit,
    onChangePage: (Int) -> Unit,
    onRefresh: () -> Unit,
    onSourceFilterChange: (SourceFilter) -> Unit,
    onAudioFilterChange: (AudioFilter) -> Unit,
    onQualityFilterChange: (QualityFilter) -> Unit,
    onSortChange: (SortOption) -> Unit,
    onResetFilters: () -> Unit,
    onOpenMovie: (MovieCardItem) -> Unit,
    onToggleWatchlist: (MovieCardItem) -> Unit,
    onToggleBookedRelease: (String) -> Unit,
    onOpenNotificationsSheet: () -> Unit,
    modifier: Modifier = Modifier
) {
    if (searchState.isSearchActive) {
        BackHandler { onSearchActiveChange(false) }
        ActiveSearchView(
            searchState = searchState,
            recentSearches = recentSearches,
            onBack = { onSearchActiveChange(false) },
            onQueryChange = onSearchQueryChange,
            onSubmit = onSearchSubmit,
            onTabChange = onSearchTabChange,
            onClearRecent = onClearRecentSearches,
            onVoiceSearchClick = onVoiceSearchClick,
            onOpenMovie = onOpenMovie,
            modifier = modifier
        )
        return
    }

    var showPageJumpDialog by remember { mutableStateOf(false) }
    var pageInput by remember { mutableStateOf(browseState.page.toString()) }

    if (showPageJumpDialog) {
        AlertDialog(
            onDismissRequest = { showPageJumpDialog = false },
            containerColor = CardSurface,
            title = { Text("পৃষ্ঠা নম্বর লিখুন (1 - ${browseState.maxPage})", color = TextPrimary) },
            text = {
                OutlinedTextField(
                    value = pageInput,
                    onValueChange = { pageInput = it.filter { ch -> ch.isDigit() } },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = EmeraldMint,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    )
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val p = pageInput.toIntOrNull() ?: browseState.page
                        showPageJumpDialog = false
                        onChangePage(p)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CrimsonPrimary)
                ) { Text("যান") }
            },
            dismissButton = {
                TextButton(onClick = { showPageJumpDialog = false }) { Text("বাতিল", color = TextSecondary) }
            }
        )
    }

    BoxWithConstraints(modifier = modifier.fillMaxSize().background(ObsidianBg)) {
        val gridColumns = if (maxWidth >= 720.dp) 5 else if (maxWidth >= 520.dp) 4 else 3
        val rowsChunked = remember(browseState.filteredItems, gridColumns) {
            browseState.filteredItems.chunked(gridColumns)
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = 110.dp)
        ) {
            // Sticky-style Top Search Bar & Nav Tabs
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ObsidianBg)
                        .padding(top = 10.dp, bottom = 6.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp)
                    ) {
                        // Brand Emblem
                        Surface(
                            color = CrimsonPrimary,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.size(38.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = "CP",
                                    color = Color.White,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp
                                )
                            }
                        }

                        Spacer(Modifier.width(10.dp))

                        // Search Pill
                        Surface(
                            color = SearchBarSurface,
                            shape = RoundedCornerShape(22.dp),
                            border = BorderStroke(1.dp, SubtleBorder),
                            modifier = Modifier
                                .weight(1f)
                                .height(44.dp)
                                .clickable { onSearchActiveChange(true) }
                                .testTag("home_search_pill")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 14.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Search,
                                    contentDescription = "Search",
                                    tint = TextSecondary,
                                    modifier = Modifier.size(19.dp)
                                )
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = "মুভি, সিরিজ বা বাংলা নাম খুঁজুন...",
                                    color = TextSecondary,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(
                                    onClick = onVoiceSearchClick,
                                    modifier = Modifier.size(32.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Mic,
                                        contentDescription = "Voice Search",
                                        tint = EmeraldMint,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.width(8.dp))

                        IconButton(
                            onClick = onOpenNotificationsSheet,
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(CardSurface)
                                .testTag("home_notifications_button")
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Notifications,
                                contentDescription = "Last 24h Uploads & Alerts",
                                tint = EmeraldMint
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    // Top Navigation Categories Row
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 14.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(CategoriesData.TOP_NAV_TABS) { (label, cat) ->
                            val selected = browseState.activeCategory.path == cat.path
                            Surface(
                                color = if (selected) CrimsonPrimary else CardSurface,
                                shape = RoundedCornerShape(18.dp),
                                border = BorderStroke(1.dp, if (selected) CrimsonPrimary else SubtleBorder),
                                modifier = Modifier
                                    .clickable { onSelectCategory(cat) }
                                    .testTag("top_nav_tab_${label.lowercase().replace(" ", "_")}")
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) Color.White else TextSecondary,
                                    fontSize = 12.5.sp,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Offline indicator if needed
            if (browseState.isOfflineFallback) {
                item {
                    Surface(
                        color = Color(0xFF2B1C12),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(10.dp)
                        ) {
                            Icon(Icons.Rounded.WifiOff, contentDescription = null, tint = AmberStar, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = "অফলাইন/ক্যাশড তালিকা দেখানো হচ্ছে — রিফ্রেশ করে লাইভ কানেকশন দেখুন",
                                color = Color(0xFFFDE68A),
                                fontSize = 12.sp,
                                modifier = Modifier.weight(1f)
                            )
                            TextButton(onClick = onRefresh) {
                                Text("Retry", color = EmeraldMint, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }

            // Hero Spotlight + Floating Mini Cards Strip (Shown on Home Page 1)
            if (browseState.activeCategory.path == "/" && browseState.page == 1 && browseState.heroSlides.isNotEmpty()) {
                item {
                    HeroSpotlightSection(
                        slides = browseState.heroSlides,
                        watchlistPaths = watchlistPaths,
                        onOpenMovie = onOpenMovie,
                        onToggleWatchlist = onToggleWatchlist
                    )
                }

                // Quick Categories Strip
                item {
                    val quickCats = browseState.homePayload?.quickCategories
                        ?.takeIf { it.isNotEmpty() }
                        ?: CategoriesData.DEFAULT_QUICK_CATEGORIES
                    Column(modifier = Modifier.padding(top = 14.dp)) {
                        Text(
                            text = "Quick Zones · দ্রুত ক্যাটাগরি",
                            color = TextPrimary,
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                        )
                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 14.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            items(quickCats, key = { it.id }) { qc ->
                                Surface(
                                    color = CardSurface,
                                    shape = RoundedCornerShape(12.dp),
                                    border = BorderStroke(1.dp, SubtleBorder),
                                    modifier = Modifier
                                        .width(138.dp)
                                        .clickable { onSelectCategoryPath(qc.path) }
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.padding(8.dp)
                                    ) {
                                        AsyncImage(
                                            model = qc.image,
                                            contentDescription = qc.title,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier
                                                .size(40.dp)
                                                .clip(RoundedCornerShape(8.dp))
                                        )
                                        Spacer(Modifier.width(8.dp))
                                        Column {
                                            Text(
                                                text = qc.title,
                                                color = TextPrimary,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Bold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = qc.bnTitle,
                                                color = TextSecondary,
                                                fontSize = 10.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Exact MovieBox Home Live Horizontal Shelves (Strictly MovieBox Only)
                val shelves = browseState.homePayload?.sections?.take(8).orEmpty()
                items(shelves, key = { it.id }) { shelf ->
                    Column(modifier = Modifier.padding(top = 16.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Surface(
                                        color = EmeraldMint.copy(alpha = 0.16f),
                                        shape = RoundedCornerShape(5.dp),
                                        border = BorderStroke(1.dp, EmeraldMint.copy(alpha = 0.45f))
                                    ) {
                                        Text(
                                            text = "MOVIEBOX",
                                            color = EmeraldMint,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp)
                                        )
                                    }
                                    Text(
                                        text = shelf.title,
                                        color = TextPrimary,
                                        style = MaterialTheme.typography.titleMedium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Text(
                                    text = shelf.bnTitle,
                                    color = TextSecondary,
                                    fontSize = 11.sp
                                )
                            }
                            TextButton(onClick = { onSelectCategoryPath(shelf.categoryPath) }) {
                                Text("সব দেখুন >", color = EmeraldMint, fontSize = 12.sp)
                            }
                        }
                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 14.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            items(shelf.items.take(14), key = { "${shelf.id}-${it.path}" }) { item ->
                                MoviePosterCard(
                                    item = item,
                                    isInWatchlist = watchlistPaths.contains(item.path),
                                    onClick = { onOpenMovie(item) },
                                    onToggleWatchlist = { onToggleWatchlist(item) },
                                    modifier = Modifier.width(114.dp)
                                )
                            }
                        }
                    }
                }

                // Strictly Separated MovieLinkBD Latest Hub (Zero mixing with MovieBox)
                if (browseState.movieLinkBdHomeItems.isNotEmpty()) {
                    item(key = "movielinkbd-home-hub") {
                        Column(modifier = Modifier.padding(top = 18.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 6.dp)
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Surface(
                                            color = CrimsonPrimary.copy(alpha = 0.2f),
                                            shape = RoundedCornerShape(5.dp),
                                            border = BorderStroke(1.dp, CrimsonPrimary.copy(alpha = 0.5f))
                                        ) {
                                            Text(
                                                text = "MOVIELINKBD",
                                                color = CrimsonPrimary,
                                                fontSize = 9.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp)
                                            )
                                        }
                                        Text(
                                            text = "MovieLinkBD Latest",
                                            color = TextPrimary,
                                            style = MaterialTheme.typography.titleMedium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                    Text(
                                        text = "মুভিলিংকবিডি আলাদা হাব · ডাইরেক্ট ডাউনলোড ও বাংলা/হিন্দি",
                                        color = TextSecondary,
                                        fontSize = 11.sp
                                    )
                                }
                                TextButton(onClick = { onSourceFilterChange(SourceFilter.MOVIELINKBD) }) {
                                    Text("সব দেখুন >", color = CrimsonPrimary, fontSize = 12.sp)
                                }
                            }
                            LazyRow(
                                contentPadding = PaddingValues(horizontal = 14.dp),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                items(browseState.movieLinkBdHomeItems.take(16), key = { "mlbd-home-${it.path}" }) { item ->
                                    MoviePosterCard(
                                        item = item,
                                        isInWatchlist = watchlistPaths.contains(item.path),
                                        onClick = { onOpenMovie(item) },
                                        onToggleWatchlist = { onToggleWatchlist(item) },
                                        modifier = Modifier.width(114.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Section Title + Dual-Source 5-Filter Bar
            item {
                Column(modifier = Modifier.padding(top = 16.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp)
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = browseState.activeCategory.label,
                                color = TextPrimary,
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = "${browseState.activeCategory.bnLabel} · পৃষ্ঠা ${browseState.page}",
                                color = TextSecondary,
                                fontSize = 11.5.sp
                            )
                        }
                        IconButton(
                            onClick = onRefresh,
                            modifier = Modifier.testTag("refresh_catalog_button")
                        ) {
                            if (browseState.loadingCatalog) {
                                CircularProgressIndicator(
                                    color = EmeraldMint,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(20.dp)
                                )
                            } else {
                                Icon(Icons.Rounded.Refresh, contentDescription = "Refresh Catalog", tint = EmeraldMint)
                            }
                        }
                    }

                    Spacer(Modifier.height(6.dp))
                    FilterAndSortStrip(
                        browseState = browseState,
                        onSourceChange = onSourceFilterChange,
                        onAudioChange = onAudioFilterChange,
                        onQualityChange = onQualityFilterChange,
                        onSortChange = onSortChange,
                        onReset = onResetFilters
                    )
                    Spacer(Modifier.height(10.dp))
                }
            }

            // 3-Column (or Responsive 4/5-Column) Dual-Source Poster Grid
            if (rowsChunked.isEmpty() && !browseState.loadingCatalog) {
                item {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(32.dp)
                    ) {
                        Text(
                            text = "এই ফিল্টারে কোনো মুভি পাওয়া যায়নি",
                            color = TextSecondary,
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Spacer(Modifier.height(10.dp))
                        OutlinedButton(onClick = onResetFilters) {
                            Text("ফিল্টার রিসেট করুন", color = EmeraldMint)
                        }
                    }
                }
            } else {
                items(rowsChunked) { rowItems ->
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                    ) {
                        rowItems.forEach { item ->
                            MoviePosterCard(
                                item = item,
                                isInWatchlist = watchlistPaths.contains(item.path),
                                onClick = { onOpenMovie(item) },
                                onToggleWatchlist = { onToggleWatchlist(item) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        repeat(gridColumns - rowItems.size) {
                            Spacer(Modifier.weight(1f))
                        }
                    }
                }
            }

            // TOP 10 THIS WEEK · সেরা ১০ হিট
            item {
                Column(modifier = Modifier.padding(top = 18.dp)) {
                    Text(
                        text = "TOP 10 THIS WEEK · সেরা ১০ হিট",
                        color = AmberStar,
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 14.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        itemsIndexed(browseState.top10Items) { idx, item ->
                            Box(modifier = Modifier.width(120.dp)) {
                                MoviePosterCard(
                                    item = item,
                                    isInWatchlist = watchlistPaths.contains(item.path),
                                    onClick = { onOpenMovie(item) },
                                    onToggleWatchlist = { onToggleWatchlist(item) },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Surface(
                                    color = CrimsonPrimary,
                                    shape = RoundedCornerShape(bottomEnd = 10.dp, topStart = 10.dp),
                                    modifier = Modifier.align(Alignment.TopStart)
                                ) {
                                    Text(
                                        text = "#${idx + 1}",
                                        color = Color.White,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 11.sp,
                                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Upcoming Releases Booking Strip
            item {
                Column(modifier = Modifier.padding(top = 18.dp)) {
                    Text(
                        text = "Coming Soon · রিমাইন্ডার সেট করুন",
                        color = TextPrimary,
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 14.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        items(CategoriesData.UPCOMING_RELEASES, key = { it.id }) { up ->
                            val isBooked = bookedReleaseIds.contains(up.id)
                            Surface(
                                color = CardSurface,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, SubtleBorder),
                                modifier = Modifier
                                    .width(156.dp)
                                    .clickable { onSearchSubmit(up.searchQuery) }
                            ) {
                                Column {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(104.dp)
                                    ) {
                                        AsyncImage(
                                            model = up.poster,
                                            contentDescription = up.title,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize()
                                        )
                                        Surface(
                                            color = Color.Black.copy(alpha = 0.78f),
                                            shape = RoundedCornerShape(6.dp),
                                            modifier = Modifier
                                                .align(Alignment.TopStart)
                                                .padding(6.dp)
                                        ) {
                                            Text(
                                                text = "${up.month} ${up.day}",
                                                color = EmeraldMint,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                    Column(modifier = Modifier.padding(8.dp)) {
                                        Text(
                                            text = up.title,
                                            color = TextPrimary,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Spacer(Modifier.height(6.dp))
                                        Surface(
                                            color = if (isBooked) EmeraldMint.copy(alpha = 0.2f) else ElevatedSurface,
                                            shape = RoundedCornerShape(8.dp),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clickable { onToggleBookedRelease(up.id) }
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.Center,
                                                modifier = Modifier.padding(vertical = 6.dp)
                                            ) {
                                                Icon(
                                                    imageVector = if (isBooked) Icons.Rounded.NotificationsActive else Icons.Rounded.Notifications,
                                                    contentDescription = "Book Reminder",
                                                    tint = if (isBooked) EmeraldMint else TextSecondary,
                                                    modifier = Modifier.size(14.dp)
                                                )
                                                Spacer(Modifier.width(4.dp))
                                                Text(
                                                    text = if (isBooked) "Alert Booked" else "Remind Me",
                                                    color = if (isBooked) EmeraldMint else TextPrimary,
                                                    fontSize = 11.sp,
                                                    fontWeight = FontWeight.SemiBold
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 520+ Page Pagination Bar
            item {
                PaginationControls(
                    currentPage = browseState.page,
                    maxPage = browseState.maxPage,
                    onPageSelect = onChangePage,
                    onOpenJumpDialog = {
                        pageInput = browseState.page.toString()
                        showPageJumpDialog = true
                    }
                )
            }
        }
    }
}

@Composable
private fun HeroSpotlightSection(
    slides: List<MovieCardItem>,
    watchlistPaths: Set<String>,
    onOpenMovie: (MovieCardItem) -> Unit,
    onToggleWatchlist: (MovieCardItem) -> Unit
) {
    val pagerState = rememberPagerState(pageCount = { slides.size })
    val scope = rememberCoroutineScope()

    LaunchedEffect(slides.size) {
        while (slides.size > 1) {
            delay(5000L)
            val next = (pagerState.currentPage + 1) % slides.size
            pagerState.animateScrollToPage(next)
        }
    }

    Column(modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) {
        HorizontalPager(
            state = pagerState,
            modifier = Modifier
                .fillMaxWidth()
                .height(250.dp)
                .padding(horizontal = 14.dp)
                .clip(RoundedCornerShape(16.dp))
        ) { idx ->
            val slide = slides[idx]
            val saved = watchlistPaths.contains(slide.path)
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clickable { onOpenMovie(slide) }
            ) {
                AsyncImage(
                    model = slide.previewImage?.takeIf { it.isNotBlank() } ?: slide.poster,
                    contentDescription = slide.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(
                                    Color.Black.copy(alpha = 0.25f),
                                    Color.Black.copy(alpha = 0.45f),
                                    Color(0xFF0C0E12).copy(alpha = 0.96f)
                                )
                            )
                        )
                )
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(14.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Surface(color = CrimsonPrimary, shape = RoundedCornerShape(6.dp)) {
                            Text(
                                text = if (CinemaUtils.isMovieBoxPath(slide.path)) "MOVIEBOX SLIDE #${idx + 1}" else "SPOTLIGHT #${idx + 1}",
                                color = Color.White,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                        Surface(color = Color.Black.copy(alpha = 0.65f), shape = RoundedCornerShape(6.dp)) {
                            Text(
                                text = "${CinemaUtils.getSourceLabel(slide.path)} · ${slide.quality}",
                                color = EmeraldMint,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                            )
                        }
                        slide.rating?.let { r ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Star, contentDescription = null, tint = AmberStar, modifier = Modifier.size(13.dp))
                                Spacer(Modifier.width(2.dp))
                                Text(r, color = AmberStar, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = slide.title,
                        color = Color.White,
                        style = MaterialTheme.typography.headlineSmall,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = { onOpenMovie(slide) },
                            colors = ButtonDefaults.buttonColors(containerColor = CrimsonPrimary),
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                            modifier = Modifier.testTag("hero_play_button")
                        ) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Watch Now", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        OutlinedButton(
                            onClick = { onToggleWatchlist(slide) },
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f)),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp)
                        ) {
                            Icon(
                                imageVector = if (saved) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                contentDescription = "Watchlist",
                                tint = if (saved) EmeraldMint else Color.White,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(4.dp))
                            Text(if (saved) "Saved" else "My List", color = Color.White, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // Overlapping Floating Mini-Cards Strip
        LazyRow(
            contentPadding = PaddingValues(horizontal = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.offset(y = (-8).dp)
        ) {
            itemsIndexed(slides) { idx, slide ->
                val isSelected = pagerState.currentPage == idx
                AsyncImage(
                    model = slide.poster,
                    contentDescription = slide.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .width(50.dp)
                        .height(68.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .border(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) EmeraldMint else SubtleBorder,
                            shape = RoundedCornerShape(8.dp)
                        )
                        .clickable {
                            scope.launch { pagerState.animateScrollToPage(idx) }
                        }
                )
            }
        }
    }
}

@Composable
private fun FilterAndSortStrip(
    browseState: BrowseUiState,
    onSourceChange: (SourceFilter) -> Unit,
    onAudioChange: (AudioFilter) -> Unit,
    onQualityChange: (QualityFilter) -> Unit,
    onSortChange: (SortOption) -> Unit,
    onReset: () -> Unit
) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item {
            FilterDropdownChip(
                label = browseState.sourceFilter.label,
                active = browseState.sourceFilter != SourceFilter.ALL,
                options = SourceFilter.entries.map { it.label to { onSourceChange(it) } }
            )
        }
        item {
            FilterDropdownChip(
                label = browseState.audioFilter.label,
                active = browseState.audioFilter != AudioFilter.ALL,
                options = AudioFilter.entries.map { it.label to { onAudioChange(it) } }
            )
        }
        item {
            FilterDropdownChip(
                label = browseState.qualityFilter.label,
                active = browseState.qualityFilter != QualityFilter.ALL,
                options = QualityFilter.entries.map { it.label to { onQualityChange(it) } }
            )
        }
        item {
            FilterDropdownChip(
                label = browseState.sortOption.label,
                active = browseState.sortOption != SortOption.HOT_HYPE,
                options = SortOption.entries.map { it.label to { onSortChange(it) } }
            )
        }
        val hasAnyFilter = browseState.sourceFilter != SourceFilter.ALL ||
            browseState.audioFilter != AudioFilter.ALL ||
            browseState.qualityFilter != QualityFilter.ALL ||
            browseState.sortOption != SortOption.HOT_HYPE
        if (hasAnyFilter) {
            item {
                Surface(
                    color = CrimsonPrimary.copy(alpha = 0.2f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.clickable(onClick = onReset)
                ) {
                    Text(
                        text = "Reset ✕",
                        color = CrimsonPrimary,
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun FilterDropdownChip(
    label: String,
    active: Boolean,
    options: List<Pair<String, () -> Unit>>
) {
    var expanded by remember { mutableStateOf(false) }
    Box {
        Surface(
            color = if (active) EmeraldMint.copy(alpha = 0.16f) else CardSurface,
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, if (active) EmeraldMint else SubtleBorder),
            modifier = Modifier.clickable { expanded = true }
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.FilterList,
                    contentDescription = null,
                    tint = if (active) EmeraldMint else TextSecondary,
                    modifier = Modifier.size(14.dp)
                )
                Spacer(Modifier.width(5.dp))
                Text(
                    text = label,
                    color = if (active) EmeraldMint else TextPrimary,
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            modifier = Modifier.background(ElevatedSurface)
        ) {
            options.forEach { (optLabel, action) ->
                DropdownMenuItem(
                    text = { Text(optLabel, color = TextPrimary, fontSize = 13.sp) },
                    onClick = {
                        expanded = false
                        action()
                    }
                )
            }
        }
    }
}

@Composable
private fun PaginationControls(
    currentPage: Int,
    maxPage: Int,
    onPageSelect: (Int) -> Unit,
    onOpenJumpDialog: () -> Unit
) {
    val startPage = (currentPage - 2).coerceAtLeast(1)
    val endPage = (startPage + 4).coerceAtMost(maxPage.coerceAtLeast(1))
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 20.dp)
    ) {
        IconButton(
            onClick = { onPageSelect(currentPage - 1) },
            enabled = currentPage > 1,
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(CardSurface)
                .testTag("pagination_prev_button")
        ) {
            Icon(Icons.Rounded.ChevronLeft, contentDescription = "Previous Page", tint = TextPrimary)
        }
        Spacer(Modifier.width(6.dp))
        for (p in startPage..endPage) {
            val active = p == currentPage
            Surface(
                color = if (active) CrimsonPrimary else CardSurface,
                shape = RoundedCornerShape(8.dp),
                modifier = Modifier
                    .padding(horizontal = 3.dp)
                    .clickable { onPageSelect(p) }
            ) {
                Text(
                    text = p.toString(),
                    color = if (active) Color.White else TextSecondary,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp)
                )
            }
        }
        Spacer(Modifier.width(6.dp))
        Surface(
            color = ElevatedSurface,
            shape = RoundedCornerShape(8.dp),
            modifier = Modifier
                .clickable(onClick = onOpenJumpDialog)
                .testTag("pagination_jump_button")
        ) {
            Text(
                text = "Go/$maxPage",
                color = EmeraldMint,
                fontSize = 11.5.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
            )
        }
        Spacer(Modifier.width(6.dp))
        IconButton(
            onClick = { onPageSelect(currentPage + 1) },
            enabled = currentPage < maxPage,
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(CardSurface)
                .testTag("pagination_next_button")
        ) {
            Icon(Icons.Rounded.ChevronRight, contentDescription = "Next Page", tint = TextPrimary)
        }
    }
}

@Composable
private fun ActiveSearchView(
    searchState: SearchUiState,
    recentSearches: List<String>,
    onBack: () -> Unit,
    onQueryChange: (String) -> Unit,
    onSubmit: (String) -> Unit,
    onTabChange: (SearchTabFilter) -> Unit,
    onClearRecent: () -> Unit,
    onVoiceSearchClick: () -> Unit,
    onOpenMovie: (MovieCardItem) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianBg)
            .padding(top = 10.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 10.dp)
        ) {
            IconButton(onClick = onBack, modifier = Modifier.testTag("search_back_button")) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = TextPrimary)
            }
            OutlinedTextField(
                value = searchState.query,
                onValueChange = onQueryChange,
                placeholder = { Text("মুভি, সিরিজ, বাংলায় বা ইংরেজিতে লিখুন...", fontSize = 13.sp) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { onSubmit(searchState.query) }),
                trailingIcon = {
                    Row {
                        if (searchState.query.isNotEmpty()) {
                            IconButton(onClick = { onQueryChange("") }) {
                                Icon(Icons.Rounded.Close, contentDescription = "Clear", tint = TextSecondary)
                            }
                        }
                        IconButton(onClick = onVoiceSearchClick) {
                            Icon(Icons.Rounded.Mic, contentDescription = "Voice Search", tint = EmeraldMint)
                        }
                    }
                },
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = SearchBarSurface,
                    unfocusedContainerColor = SearchBarSurface,
                    focusedBorderColor = EmeraldMint,
                    unfocusedBorderColor = SubtleBorder,
                    focusedTextColor = TextPrimary,
                    unfocusedTextColor = TextPrimary
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .weight(1f)
                    .testTag("active_search_input")
            )
        }

        // Search Scope Tabs
        LazyRow(
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(SearchTabFilter.entries) { tab ->
                val selected = searchState.searchTab == tab
                Surface(
                    color = if (selected) CrimsonPrimary else CardSurface,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.clickable { onTabChange(tab) }
                ) {
                    Text(
                        text = tab.label,
                        color = if (selected) Color.White else TextSecondary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
        }

        var searchSourceView by remember { mutableStateOf(SourceFilter.ALL) }

        // Strictly Separated Site Filter Pills when searching
        if (searchState.query.trim().length >= 2) {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                item {
                    val selected = searchSourceView == SourceFilter.ALL
                    Surface(
                        color = if (selected) ElevatedSurface else CardSurface,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, if (selected) AmberStar else SubtleBorder),
                        modifier = Modifier
                            .clickable { searchSourceView = SourceFilter.ALL }
                            .testTag("search_source_all")
                    ) {
                        Text(
                            text = "Both Separated (${searchState.movieBoxResults.size + searchState.movieLinkBdResults.size})",
                            color = if (selected) AmberStar else TextSecondary,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp)
                        )
                    }
                }
                item {
                    val selected = searchSourceView == SourceFilter.MOVIEBOX
                    Surface(
                        color = if (selected) EmeraldMint.copy(alpha = 0.18f) else CardSurface,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, if (selected) EmeraldMint else SubtleBorder),
                        modifier = Modifier
                            .clickable { searchSourceView = SourceFilter.MOVIEBOX }
                            .testTag("search_source_moviebox")
                    ) {
                        Text(
                            text = "MovieBox (${searchState.movieBoxResults.size})",
                            color = if (selected) EmeraldMint else TextSecondary,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp)
                        )
                    }
                }
                item {
                    val selected = searchSourceView == SourceFilter.MOVIELINKBD
                    Surface(
                        color = if (selected) CrimsonPrimary.copy(alpha = 0.2f) else CardSurface,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, if (selected) CrimsonPrimary else SubtleBorder),
                        modifier = Modifier
                            .clickable { searchSourceView = SourceFilter.MOVIELINKBD }
                            .testTag("search_source_movielinkbd")
                    ) {
                        Text(
                            text = "MovieLinkBD (${searchState.movieLinkBdResults.size})",
                            color = if (selected) CrimsonPrimary else TextSecondary,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp)
                        )
                    }
                }
            }
        }

        if (searchState.query.trim().length < 2 && searchState.hotSearchKeywords.isNotEmpty()) {
            Text(
                text = "MovieBox Trending Suggestions · জনপ্রিয় সার্চ",
                color = EmeraldMint,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp)
            )
            LazyRow(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(searchState.hotSearchKeywords) { keyword ->
                    Surface(
                        color = EmeraldMint.copy(alpha = 0.12f),
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, EmeraldMint.copy(alpha = 0.35f)),
                        modifier = Modifier.clickable { onSubmit(keyword) }
                    ) {
                        Text(
                            text = keyword,
                            color = TextPrimary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                        )
                    }
                }
            }
        }

        if (searchState.query.trim().length < 2 && recentSearches.isNotEmpty()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp)
            ) {
                Text("Recent Searches", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                TextButton(onClick = onClearRecent) {
                    Text("Clear", color = CrimsonPrimary, fontSize = 12.sp)
                }
            }
            LazyRow(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(recentSearches) { recent ->
                    Surface(
                        color = CardSurface,
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, SubtleBorder),
                        modifier = Modifier.clickable { onSubmit(recent) }
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Rounded.History, contentDescription = null, tint = TextSecondary, modifier = Modifier.size(14.dp))
                            Spacer(Modifier.width(5.dp))
                            Text(recent, color = TextPrimary, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        if (searchState.loadingSuggestions) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.fillMaxWidth().padding(24.dp)
            ) {
                CircularProgressIndicator(color = EmeraldMint)
            }
        } else {
            val showMb = searchSourceView == SourceFilter.ALL || searchSourceView == SourceFilter.MOVIEBOX
            val showMlbd = searchSourceView == SourceFilter.ALL || searchSourceView == SourceFilter.MOVIELINKBD
            val mbList = if (showMb) searchState.movieBoxResults else emptyList()
            val mlbdList = if (showMlbd) searchState.movieLinkBdResults else emptyList()

            LazyColumn(
                contentPadding = PaddingValues(start = 14.dp, top = 8.dp, end = 14.dp, bottom = 100.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                if (mbList.isNotEmpty()) {
                    item(key = "search-header-moviebox") {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 4.dp, bottom = 2.dp)
                        ) {
                            Surface(
                                color = EmeraldMint.copy(alpha = 0.18f),
                                shape = RoundedCornerShape(6.dp),
                                border = BorderStroke(1.dp, EmeraldMint.copy(alpha = 0.5f))
                            ) {
                                Text(
                                    text = "MOVIEBOX",
                                    color = EmeraldMint,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                                )
                            }
                            Text(
                                text = "মুভিবক্স রেজাল্ট (${mbList.size})",
                                color = TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    items(mbList, key = { "mb-search-${it.path}" }) { item ->
                        SearchResultListItem(item = item, onClick = { onOpenMovie(item) })
                    }
                }

                if (mlbdList.isNotEmpty()) {
                    item(key = "search-header-movielinkbd") {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = if (mbList.isNotEmpty()) 14.dp else 4.dp, bottom = 2.dp)
                        ) {
                            Surface(
                                color = CrimsonPrimary.copy(alpha = 0.2f),
                                shape = RoundedCornerShape(6.dp),
                                border = BorderStroke(1.dp, CrimsonPrimary.copy(alpha = 0.55f))
                            ) {
                                Text(
                                    text = "MOVIELINKBD",
                                    color = CrimsonPrimary,
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
                                )
                            }
                            Text(
                                text = "মুভিলিংকবিডি রেজাল্ট (${mlbdList.size})",
                                color = TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    items(mlbdList, key = { "mlbd-search-${it.path}" }) { item ->
                        SearchResultListItem(item = item, onClick = { onOpenMovie(item) })
                    }
                }

                if (searchState.query.trim().length >= 2 && mbList.isEmpty() && mlbdList.isEmpty()) {
                    item(key = "search-empty-state") {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 36.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Search,
                                contentDescription = null,
                                tint = TextSecondary,
                                modifier = Modifier.size(36.dp)
                            )
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = "\"${searchState.query}\" এর কোনো রেজাল্ট পাওয়া যায়নি",
                                color = TextPrimary,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                text = "অন্য নাম বা ইংরেজি বানান দিয়ে চেষ্টা করুন",
                                color = TextSecondary,
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }
        }
    }
}
