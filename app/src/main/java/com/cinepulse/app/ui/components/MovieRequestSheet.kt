package com.cinepulse.app.ui.components

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Dns
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.cinepulse.app.data.CinemaUtils
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.UserMovieRequest
import com.cinepulse.app.ui.theme.AmberStar
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SearchBarSurface
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary
import com.cinepulse.app.viewmodel.RequestsAndHealthUiState

@Composable
fun MovieRequestSheet(
    state: RequestsAndHealthUiState,
    requests: List<UserMovieRequest>,
    onClose: () -> Unit,
    onSiteFilterChange: (String) -> Unit,
    onRefresh24h: () -> Unit,
    onOpenMovie: (MovieCardItem) -> Unit,
    onSubmitRequest: (String, String, String, String) -> Unit,
    onCheckMirrorHealth: () -> Unit
) {
    BackHandler(onBack = onClose)
    var selectedTab by remember(state.initialTab) { mutableIntStateOf(state.initialTab) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
            .statusBarsPadding()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Live 24h & Server Hub",
                    color = TextPrimary,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = "গত ২৪ ঘণ্টার আপলোড, মুভি রিকোয়েস্ট এবং মিরর হেলথ চেক",
                    color = TextSecondary,
                    fontSize = 11.sp
                )
            }
            IconButton(onClick = onClose, modifier = Modifier.testTag("requests_sheet_close")) {
                Icon(Icons.Rounded.Close, contentDescription = "Close", tint = TextPrimary)
            }
        }

        TabRow(
            selectedTabIndex = selectedTab,
            containerColor = CardSurface,
            contentColor = EmeraldMint,
            indicator = { tabPositions ->
                TabRowDefaults.SecondaryIndicator(
                    modifier = Modifier.tabIndicatorOffset(tabPositions[selectedTab]),
                    color = CrimsonPrimary
                )
            }
        ) {
            Tab(
                selected = selectedTab == 0,
                onClick = { selectedTab = 0 },
                text = { Text("Last 24h Uploads", fontSize = 12.5.sp, fontWeight = FontWeight.Bold) }
            )
            Tab(
                selected = selectedTab == 1,
                onClick = {
                    selectedTab = 1
                    if (state.nodeHealthResults.isEmpty()) onCheckMirrorHealth()
                },
                text = { Text("Request & Mirrors", fontSize = 12.5.sp, fontWeight = FontWeight.Bold) }
            )
        }

        if (selectedTab == 0) {
            Uploads24hTab(
                state = state,
                onSiteFilterChange = onSiteFilterChange,
                onRefresh = onRefresh24h,
                onOpenMovie = onOpenMovie
            )
        } else {
            RequestAndMirrorsTab(
                state = state,
                requests = requests,
                onSubmitRequest = onSubmitRequest,
                onCheckHealth = onCheckMirrorHealth
            )
        }
    }
}

@Composable
private fun Uploads24hTab(
    state: RequestsAndHealthUiState,
    onSiteFilterChange: (String) -> Unit,
    onRefresh: () -> Unit,
    onOpenMovie: (MovieCardItem) -> Unit
) {
    val filtered = remember(state.uploads24h, state.siteFilter) {
        when (state.siteFilter) {
            "MOVIEBOX" -> state.uploads24h.filter { CinemaUtils.isMovieBoxPath(it.path) }
            "MOVIELINKBD" -> state.uploads24h.filter { !CinemaUtils.isMovieBoxPath(it.path) }
            else -> state.uploads24h
        }
    }
    val nowMs = remember(state.uploads24h) { System.currentTimeMillis() }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            listOf("ALL" to "All Sites", "MOVIEBOX" to "MovieBox", "MOVIELINKBD" to "MovieLinkBD").forEach { (id, lbl) ->
                val active = state.siteFilter == id
                Surface(
                    color = if (active) CrimsonPrimary else CardSurface,
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, if (active) CrimsonPrimary else SubtleBorder),
                    modifier = Modifier.clickable { onSiteFilterChange(id) }
                ) {
                    Text(
                        text = lbl,
                        color = if (active) Color.White else TextSecondary,
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
            Spacer(Modifier.weight(1f))
            IconButton(onClick = onRefresh) {
                if (state.loadingUploads24h) {
                    CircularProgressIndicator(color = EmeraldMint, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
                } else {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Refresh 24h", tint = EmeraldMint)
                }
            }
        }

        LazyColumn(
            contentPadding = PaddingValues(start = 14.dp, top = 4.dp, end = 14.dp, bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.fillMaxSize()
        ) {
            itemsIndexed(filtered, key = { idx, it -> "${it.path}-$idx" }) { idx, item ->
                val (clockBn, agoBn) = remember(item.path, nowMs) {
                    CinemaUtils.getExactBengaliUploadTime(item, idx, nowMs)
                }
                Surface(
                    color = CardSurface,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, SubtleBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenMovie(item) }
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(10.dp)
                    ) {
                        AsyncImage(
                            model = item.poster,
                            contentDescription = item.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .width(56.dp)
                                .height(80.dp)
                                .clip(RoundedCornerShape(8.dp))
                        )
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = item.title,
                                color = TextPrimary,
                                fontSize = 13.5.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(Modifier.height(4.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Schedule, contentDescription = null, tint = EmeraldMint, modifier = Modifier.size(13.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = "$clockBn · $agoBn",
                                    color = EmeraldMint,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = "${CinemaUtils.getSourceLabel(item.path)} · ${item.quality} · ${CinemaUtils.formatShortLanguage(item.language)}",
                                color = TextSecondary,
                                fontSize = 11.sp
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RequestAndMirrorsTab(
    state: RequestsAndHealthUiState,
    requests: List<UserMovieRequest>,
    onSubmitRequest: (String, String, String, String) -> Unit,
    onCheckHealth: () -> Unit
) {
    var title by remember { mutableStateOf("") }
    var type by remember { mutableStateOf("MOVIE") }
    var language by remember { mutableStateOf("Bangla Dubbed") }
    var notes by remember { mutableStateOf("") }

    LazyColumn(
        contentPadding = PaddingValues(start = 14.dp, top = 12.dp, end = 14.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        // Mirror Health Section
        item {
            Surface(
                color = CardSurface,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, SubtleBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.Dns, contentDescription = null, tint = EmeraldMint, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Dual-Source Server Ping", color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = onCheckHealth,
                            enabled = !state.checkingHealth,
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            modifier = Modifier.testTag("ping_mirrors_button")
                        ) {
                            Text(if (state.checkingHealth) "Testing..." else "Ping Live", color = EmeraldMint, fontSize = 11.5.sp)
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    state.nodeHealthResults.forEach { node ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 5.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(9.dp)
                                    .clip(CircleShape)
                                    .background(if (node.online) EmeraldMint else CrimsonPrimary)
                            )
                            Spacer(Modifier.width(8.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(node.name, color = TextPrimary, fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold)
                                Text(node.domain, color = TextSecondary, fontSize = 10.5.sp)
                            }
                            Text(
                                text = if (node.online) "${node.latencyMs}ms · Online" else "Offline",
                                color = if (node.online) EmeraldMint else CrimsonPrimary,
                                fontSize = 11.5.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // Request Form
        item {
            Surface(
                color = CardSurface,
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.dp, SubtleBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(14.dp)
                ) {
                    Text("নতুন মুভি / সিরিজ রিকোয়েস্ট করুন", color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text("Movie or Series Title") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = SearchBarSurface,
                            unfocusedContainerColor = SearchBarSurface,
                            focusedBorderColor = EmeraldMint,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        modifier = Modifier.fillMaxWidth().testTag("request_title_input")
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("MOVIE", "SERIES", "ANIME").forEach { t ->
                            val active = type == t
                            Surface(
                                color = if (active) CrimsonPrimary else SearchBarSurface,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.clickable { type = t }
                            ) {
                                Text(
                                    text = t,
                                    color = if (active) Color.White else TextSecondary,
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                )
                            }
                        }
                    }
                    OutlinedTextField(
                        value = language,
                        onValueChange = { language = it },
                        label = { Text("Preferred Language / Dub") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = SearchBarSurface,
                            unfocusedContainerColor = SearchBarSurface,
                            focusedBorderColor = EmeraldMint,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = notes,
                        onValueChange = { notes = it },
                        label = { Text("Year or Notes (Optional)") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = SearchBarSurface,
                            unfocusedContainerColor = SearchBarSurface,
                            focusedBorderColor = EmeraldMint,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = {
                            if (title.isNotBlank()) {
                                onSubmitRequest(title, type, language, notes)
                                title = ""
                                notes = ""
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = CrimsonPrimary),
                        modifier = Modifier.fillMaxWidth().testTag("submit_request_button")
                    ) {
                        Icon(Icons.Rounded.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Submit Request", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Saved Room Requests List
        if (requests.isNotEmpty()) {
            item {
                Text("Your Submitted Requests", color = TextPrimary, fontSize = 13.5.sp, fontWeight = FontWeight.Bold)
            }
            itemsIndexed(requests, key = { _, req -> req.id }) { _, req ->
                Surface(
                    color = CardSurface,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, SubtleBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(12.dp)
                    ) {
                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = EmeraldMint, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(req.title, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                            Text("${req.type} · ${req.language}", color = TextSecondary, fontSize = 11.sp)
                        }
                        Text(req.status, color = AmberStar, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
