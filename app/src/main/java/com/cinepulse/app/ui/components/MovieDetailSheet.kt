package com.cinepulse.app.ui.components

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Subtitles
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.WatchlistFolder
import com.cinepulse.app.ui.player.CinePulseVideoPlayer
import com.cinepulse.app.ui.theme.AmberStar
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.ElevatedSurface
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary
import com.cinepulse.app.viewmodel.PlayerDetailUiState

@Composable
fun MovieDetailSheet(
    state: PlayerDetailUiState,
    isInWatchlist: Boolean,
    savedFolder: String?,
    onMinimizeToMiniPlayer: () -> Unit,
    onClose: () -> Unit,
    onToggleFullscreen: () -> Unit,
    onEnterPip: () -> Unit,
    onSelectEpisode: (Int) -> Unit,
    onSelectSource: (Int) -> Unit,
    onSwitchDub: (String) -> Unit,
    onToggleWatchlist: (MovieCardItem, WatchlistFolder) -> Unit,
    onToggleSubtitles: () -> Unit,
    onToggleAutoNext: () -> Unit,
    onExtendSubtitleTranslation: (Long) -> Unit,
    onProgressUpdate: (Long, Long) -> Unit,
    onPlaybackEnded: () -> Unit,
    onReportBroken: () -> Unit,
    onDownloadFile: (String, String, String?) -> Unit,
    onSearchCast: (String) -> Unit,
    onOpenRelatedMovie: (MovieCardItem) -> Unit
) {
    val movie = state.selectedMovie ?: return
    val detail = state.detailData
    val context = LocalContext.current
    val activeEp = state.episodes.getOrNull(state.activeEpisodeIdx)
    val sources = activeEp?.sources.orEmpty()

    BackHandler {
        if (state.isFullscreen) {
            onToggleFullscreen()
        } else {
            onMinimizeToMiniPlayer()
        }
    }

    if (state.isFullscreen) {
        Box(modifier = Modifier.fillMaxSize().background(Color.Black)) {
            CinePulseVideoPlayer(
                title = detail?.title ?: movie.title,
                posterUrl = detail?.poster?.ifBlank { movie.poster } ?: movie.poster,
                sources = sources,
                activeSourceIdx = state.activeSourceIdx,
                onSelectSource = onSelectSource,
                resumeSeekSeconds = state.resumeSeekSeconds,
                isFullscreen = true,
                onToggleFullscreen = onToggleFullscreen,
                onEnterPip = onEnterPip,
                subtitlesEnabled = state.subtitlesEnabled,
                onToggleSubtitles = onToggleSubtitles,
                subtitleResult = state.subtitleResult,
                subtitleLoading = state.subtitleLoading,
                onExtendSubtitleTranslation = onExtendSubtitleTranslation,
                onProgressUpdate = onProgressUpdate,
                onPlaybackEnded = onPlaybackEnded,
                modifier = Modifier.fillMaxSize()
            )
        }
        return
    }

    var showFolderMenu by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
            .statusBarsPadding()
    ) {
        // Top Header with Minimize & Close
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.Black)
                .padding(horizontal = 8.dp, vertical = 4.dp)
        ) {
            IconButton(
                onClick = onMinimizeToMiniPlayer,
                modifier = Modifier.testTag("detail_minimize_button")
            ) {
                Icon(Icons.Rounded.KeyboardArrowDown, contentDescription = "Mini Player", tint = Color.White)
            }
            Text(
                text = detail?.title ?: movie.title,
                color = Color.White,
                style = MaterialTheme.typography.titleSmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            IconButton(
                onClick = onClose,
                modifier = Modifier.testTag("detail_close_button")
            ) {
                Icon(Icons.Rounded.Close, contentDescription = "Close Player", tint = Color.White)
            }
        }

        // Video Player
        Box(modifier = Modifier.fillMaxWidth()) {
            CinePulseVideoPlayer(
                title = detail?.title ?: movie.title,
                posterUrl = detail?.poster?.ifBlank { movie.poster } ?: movie.poster,
                sources = sources,
                activeSourceIdx = state.activeSourceIdx,
                onSelectSource = onSelectSource,
                resumeSeekSeconds = state.resumeSeekSeconds,
                isFullscreen = false,
                onToggleFullscreen = onToggleFullscreen,
                onEnterPip = onEnterPip,
                subtitlesEnabled = state.subtitlesEnabled,
                onToggleSubtitles = onToggleSubtitles,
                subtitleResult = state.subtitleResult,
                subtitleLoading = state.subtitleLoading,
                onExtendSubtitleTranslation = onExtendSubtitleTranslation,
                onProgressUpdate = onProgressUpdate,
                onPlaybackEnded = onPlaybackEnded
            )
            if (state.resolvingEpisode) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .matchParentSize()
                        .background(Color.Black.copy(alpha = 0.65f))
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = EmeraldMint)
                        Spacer(Modifier.height(6.dp))
                        Text("এপিসোড স্ট্রীম লোড হচ্ছে...", color = Color.White, fontSize = 12.sp)
                    }
                }
            }
        }

        if (state.loadingDetail) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.fillMaxSize()
            ) {
                CircularProgressIndicator(color = CrimsonPrimary)
            }
            return
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 14.dp, top = 12.dp, end = 14.dp, bottom = 40.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Metadata Header
            item {
                Column {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Surface(color = CrimsonPrimary, shape = RoundedCornerShape(6.dp)) {
                            Text(
                                text = CinemaUtils.getSourceLabel(movie.path),
                                color = Color.White,
                                fontSize = 10.5.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                        Text(
                            text = "${detail?.qualityNote ?: movie.quality} · ${detail?.language ?: movie.language}",
                            color = EmeraldMint,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = detail?.title ?: movie.title,
                        color = TextPrimary,
                        style = MaterialTheme.typography.headlineSmall
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${detail?.releaseDate ?: "2026"} · ${detail?.genre ?: "Cinema"} · ${detail?.resolution ?: "1080p | 720p"}",
                        color = TextSecondary,
                        fontSize = 12.sp
                    )
                    detail?.communityScore?.let { score ->
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "★ ${score.recommendedPercent}% Recommended (${score.totalVotes} votes) · ${score.verdict}",
                            color = AmberStar,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }

            // Action Buttons (Save to Folder, Auto-Bangla Subtitle info, Share, Report)
            item {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(modifier = Modifier.weight(1f)) {
                        Button(
                            onClick = { showFolderMenu = true },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (isInWatchlist) EmeraldMint.copy(alpha = 0.2f) else CardSurface
                            ),
                            border = BorderStroke(1.dp, if (isInWatchlist) EmeraldMint else SubtleBorder),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("detail_watchlist_button")
                        ) {
                            Icon(
                                imageVector = if (isInWatchlist) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                contentDescription = null,
                                tint = if (isInWatchlist) EmeraldMint else TextPrimary,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(5.dp))
                            Text(
                                text = if (isInWatchlist) {
                                    WatchlistFolder.fromId(savedFolder).label
                                } else "Save List",
                                color = if (isInWatchlist) EmeraldMint else TextPrimary,
                                fontSize = 12.sp,
                                maxLines = 1
                            )
                        }
                        DropdownMenu(
                            expanded = showFolderMenu,
                            onDismissRequest = { showFolderMenu = false },
                            modifier = Modifier.background(ElevatedSurface)
                        ) {
                            WatchlistFolder.entries.forEach { folder ->
                                DropdownMenuItem(
                                    text = { Text(folder.label, color = TextPrimary) },
                                    onClick = {
                                        showFolderMenu = false
                                        onToggleWatchlist(movie, folder)
                                    }
                                )
                            }
                        }
                    }

                    OutlinedButton(
                        onClick = {
                            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"
                                putExtra(Intent.EXTRA_TEXT, "Watch ${detail?.title ?: movie.title} on CinePulse!")
                            }
                            context.startActivity(Intent.createChooser(sendIntent, "Share"))
                        },
                        border = BorderStroke(1.dp, SubtleBorder),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.testTag("detail_share_button")
                    ) {
                        Icon(Icons.Rounded.Share, contentDescription = "Share", tint = TextPrimary, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Share", color = TextPrimary, fontSize = 12.sp)
                    }

                    OutlinedButton(
                        onClick = onReportBroken,
                        border = BorderStroke(1.dp, SubtleBorder),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.testTag("detail_report_button")
                    ) {
                        Icon(
                            Icons.Rounded.ReportProblem,
                            contentDescription = "Report Broken Link",
                            tint = if (state.brokenReportSent) EmeraldMint else AmberStar,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }
            }

            // Subtitle & Auto-Next Status Card
            item {
                Surface(
                    color = CardSurface,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, SubtleBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                Icon(Icons.Rounded.Subtitles, contentDescription = null, tint = EmeraldMint, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Column {
                                    Text("Auto বাংলা সাবটাইটেল", color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                    Text(
                                        text = when {
                                            state.subtitleLoading -> "সাবটাইটেল খোঁজা ও বাংলা অনুবাদ চলছে..."
                                            state.subtitleResult != null -> state.subtitleResult.sourceLabel
                                            else -> "এই মুভির সাবটাইটেল পাওয়া যায়নি"
                                        },
                                        color = TextSecondary,
                                        fontSize = 11.sp
                                    )
                                }
                            }
                            Switch(
                                checked = state.subtitlesEnabled,
                                onCheckedChange = { onToggleSubtitles() },
                                colors = SwitchDefaults.colors(checkedThumbColor = ObsidianBg, checkedTrackColor = EmeraldMint)
                            )
                        }
                        if (state.episodes.size > 1) {
                            Spacer(Modifier.height(8.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Auto-Play Next Episode", color = TextPrimary, fontSize = 12.5.sp)
                                Switch(
                                    checked = state.autoNextEpisode,
                                    onCheckedChange = { onToggleAutoNext() },
                                    colors = SwitchDefaults.colors(checkedThumbColor = ObsidianBg, checkedTrackColor = CrimsonPrimary)
                                )
                            }
                        }
                    }
                }
            }

            // Dub / Language Switcher Pills
            val dubs = detail?.dubs.orEmpty()
            if (dubs.size > 1) {
                item {
                    Column {
                        Text("Audio / Dub Editions", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(6.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(dubs, key = { it.path }) { dub ->
                                Surface(
                                    color = if (dub.active) CrimsonPrimary else CardSurface,
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, if (dub.active) CrimsonPrimary else SubtleBorder),
                                    modifier = Modifier.clickable { onSwitchDub(dub.path) }
                                ) {
                                    Text(
                                        text = dub.label,
                                        color = if (dub.active) Color.White else TextPrimary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Stream Server / Quality Pills
            if (sources.isNotEmpty()) {
                item {
                    Column {
                        Text("Streaming Servers & Quality", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(6.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            itemsIndexed(sources) { idx, src ->
                                val selected = idx == state.activeSourceIdx
                                Surface(
                                    color = if (selected) EmeraldMint.copy(alpha = 0.2f) else CardSurface,
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, if (selected) EmeraldMint else SubtleBorder),
                                    modifier = Modifier.clickable { onSelectSource(idx) }
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp)
                                    ) {
                                        Icon(
                                            Icons.Rounded.PlayArrow,
                                            contentDescription = null,
                                            tint = if (selected) EmeraldMint else TextSecondary,
                                            modifier = Modifier.size(15.dp)
                                        )
                                        Spacer(Modifier.width(4.dp))
                                        Text(
                                            text = "${src.qualityLabel} · ${src.audio}${src.sizeLabel?.let { " ($it)" } ?: ""}",
                                            color = if (selected) EmeraldMint else TextPrimary,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Season & Episode Selector
            if (state.episodes.size > 1) {
                item {
                    val seasons = remember(state.episodes) {
                        state.episodes.mapNotNull { it.season }.distinct().sorted().ifEmpty { listOf(1) }
                    }
                    var selectedSeason by remember(state.activeEpisodeIdx) {
                        mutableIntStateOf(activeEp?.season ?: seasons.first())
                    }
                    val epsInSeason = remember(state.episodes, selectedSeason) {
                        state.episodes.withIndex().filter { (_, ep) -> (ep.season ?: 1) == selectedSeason }
                    }

                    Column {
                        Text("Episodes (${state.episodes.size})", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        if (seasons.size > 1) {
                            Spacer(Modifier.height(6.dp))
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(seasons) { s ->
                                    val active = s == selectedSeason
                                    Surface(
                                        color = if (active) CrimsonPrimary else CardSurface,
                                        shape = RoundedCornerShape(16.dp),
                                        modifier = Modifier.clickable { selectedSeason = s }
                                    ) {
                                        Text(
                                            text = "Season $s",
                                            color = if (active) Color.White else TextSecondary,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                        )
                                    }
                                }
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(epsInSeason, key = { it.index }) { (globalIdx, ep) ->
                                val active = globalIdx == state.activeEpisodeIdx
                                Surface(
                                    color = if (active) CrimsonPrimary else CardSurface,
                                    shape = RoundedCornerShape(10.dp),
                                    border = BorderStroke(1.dp, if (active) CrimsonPrimary else SubtleBorder),
                                    modifier = Modifier.clickable { onSelectEpisode(globalIdx) }
                                ) {
                                    Text(
                                        text = ep.label,
                                        color = if (active) Color.White else TextPrimary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 13.dp, vertical = 9.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Direct Download Buttons
            val downloads = detail?.downloadButtons.orEmpty().ifEmpty {
                sources.mapNotNull { src ->
                    val dlUrl = src.downloadUrl.ifBlank { src.url }
                    if (dlUrl.isBlank()) null else com.cinepulse.app.model.DirectDownloadButton(
                        label = "Download ${src.qualityLabel}",
                        url = dlUrl,
                        quality = src.qualityLabel,
                        size = src.sizeLabel.orEmpty()
                    )
                }
            }
            if (downloads.isNotEmpty()) {
                item {
                    Column {
                        Text("Direct Fast Download", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(6.dp))
                        downloads.forEach { btn ->
                            Surface(
                                color = CardSurface,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, EmeraldMint.copy(alpha = 0.35f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp)
                                    .clickable {
                                        val isDirectMedia = btn.url.contains(".mp4", true) ||
                                            btn.url.contains(".mkv", true) ||
                                            btn.url.contains("hakunaymatata", true)
                                        if (isDirectMedia) {
                                            onDownloadFile(btn.url, "${detail?.title ?: movie.title}_${btn.quality}.mp4", sources.firstOrNull()?.referer)
                                        } else {
                                            runCatching {
                                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(btn.url)))
                                            }
                                        }
                                    }
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(12.dp)
                                ) {
                                    Icon(Icons.Rounded.Download, contentDescription = null, tint = EmeraldMint, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(btn.label, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                                        if (btn.size.isNotBlank()) {
                                            Text("Size: ${btn.size}", color = TextSecondary, fontSize = 11.sp)
                                        }
                                    }
                                    Text(btn.quality, color = EmeraldMint, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }

            // Storyline
            detail?.storyline?.takeIf { it.isNotBlank() }?.let { story ->
                item {
                    Column {
                        Text("Storyline · কাহিনী সংক্ষেপ", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(4.dp))
                        Text(text = story, color = TextSecondary, fontSize = 13.sp, lineHeight = 19.sp)
                    }
                }
            }

            // Screenshots
            val shots = detail?.screenshots.orEmpty()
            if (shots.isNotEmpty()) {
                item {
                    Column {
                        Text("Screenshots", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(6.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(shots) { imgUrl ->
                                AsyncImage(
                                    model = imgUrl,
                                    contentDescription = "Screenshot",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .width(180.dp)
                                        .height(102.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .border(1.dp, SubtleBorder, RoundedCornerShape(10.dp))
                                )
                            }
                        }
                    }
                }
            }

            // Cast
            val castList = detail?.cast.orEmpty()
            if (castList.isNotEmpty()) {
                item {
                    Column {
                        Text("Top Cast · অভিনয়ে", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(6.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(castList) { actor ->
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    modifier = Modifier
                                        .width(78.dp)
                                        .clickable { onSearchCast(actor.name) }
                                ) {
                                    AsyncImage(
                                        model = actor.photo.ifBlank { movie.poster },
                                        contentDescription = actor.name,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .size(58.dp)
                                            .clip(CircleShape)
                                            .border(1.dp, SubtleBorder, CircleShape)
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = actor.name,
                                        color = TextPrimary,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = actor.role,
                                        color = TextSecondary,
                                        fontSize = 9.5.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Related Seasons / Movies
            val related = detail?.relatedSeasons.orEmpty()
            if (related.isNotEmpty()) {
                item {
                    Column {
                        Text("More Like This · সম্পর্কিত", color = TextPrimary, style = MaterialTheme.typography.titleSmall)
                        Spacer(Modifier.height(8.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(related, key = { it.path }) { rel ->
                                MoviePosterCard(
                                    item = rel,
                                    isInWatchlist = false,
                                    onClick = { onOpenRelatedMovie(rel) },
                                    onToggleWatchlist = { onToggleWatchlist(rel, WatchlistFolder.FAVORITES) },
                                    modifier = Modifier.width(114.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
