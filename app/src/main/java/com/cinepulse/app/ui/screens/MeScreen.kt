package com.cinepulse.app.ui.screens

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Dns
import androidx.compose.material.icons.rounded.MovieFilter
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.Upload
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cinepulse.app.ui.theme.AmberStar
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary

@Composable
fun MeScreen(
    watchlistCount: Int,
    historyCount: Int,
    requestsCount: Int,
    onOpenWatchlistTab: () -> Unit,
    onOpen24hUploads: () -> Unit,
    onOpenMirrorAndRequestSheet: () -> Unit,
    onExportBackup: () -> Unit,
    onImportBackup: () -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentPadding = PaddingValues(start = 14.dp, top = 16.dp, end = 14.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Surface(
                color = CardSurface,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, SubtleBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(16.dp)
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(56.dp)
                            .clip(CircleShape)
                            .background(CrimsonPrimary.copy(alpha = 0.2f))
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.PhoneAndroid,
                            contentDescription = "Local Device Profile",
                            tint = CrimsonPrimary,
                            modifier = Modifier.size(30.dp)
                        )
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "CinePulse Native Hub",
                            color = TextPrimary,
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = "লোকাল স্টোরেজ (Room DB) · লগইন ছাড়াই সব ডেটা নিরাপদ",
                            color = TextSecondary,
                            fontSize = 11.5.sp
                        )
                        Spacer(Modifier.height(6.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            StatPill("$watchlistCount Saved", EmeraldMint)
                            StatPill("$historyCount Watched", AmberStar)
                            StatPill("$requestsCount Requests", Color(0xFF60A5FA))
                        }
                    }
                }
            }
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.Bookmark,
                iconTint = EmeraldMint,
                title = "My List & Continue Watching",
                subtitle = "আপনার সেভ করা মুভি এবং যেখানে থামিয়েছিলেন",
                onClick = onOpenWatchlistTab,
                testTag = "me_watchlist_row"
            )
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.NotificationsActive,
                iconTint = AmberStar,
                title = "New Uploads · Last 24 Hours",
                subtitle = "গত ২৪ ঘণ্টায় MovieBox ও MovieLinkBD তে আসা সব মুভি",
                onClick = onOpen24hUploads,
                testTag = "me_24h_uploads_row"
            )
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.Dns,
                iconTint = EmeraldMint,
                title = "Live Mirror Health & Server Ping",
                subtitle = "MovieBox ও MovieLinkBD ডোমেইনগুলোর স্পিড পরীক্ষা করুন",
                onClick = onOpenMirrorAndRequestSheet,
                testTag = "me_mirror_health_row"
            )
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.MovieFilter,
                iconTint = CrimsonPrimary,
                title = "Request Movie / Report Broken Link",
                subtitle = "নতুন মুভি বা সিরিজের অনুরোধ পাঠান",
                onClick = onOpenMirrorAndRequestSheet,
                testTag = "me_request_movie_row"
            )
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.Download,
                iconTint = EmeraldMint,
                title = "Export Watchlist Backup (JSON)",
                subtitle = "আপনার সব সেভ করা তালিকা ফাইলে সংরক্ষণ করুন",
                onClick = onExportBackup,
                testTag = "me_export_backup_row"
            )
        }

        item {
            MeActionRow(
                icon = Icons.Rounded.Upload,
                iconTint = TextPrimary,
                title = "Restore Watchlist Backup (JSON)",
                subtitle = "আগের ব্যাকআপ ফাইল থেকে তালিকা ফিরিয়ে আনুন",
                onClick = onImportBackup,
                testTag = "me_import_backup_row"
            )
        }
    }
}

@Composable
private fun StatPill(label: String, tint: Color) {
    Surface(
        color = tint.copy(alpha = 0.14f),
        shape = RoundedCornerShape(6.dp)
    ) {
        Text(
            text = label,
            color = tint,
            fontSize = 10.5.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp)
        )
    }
}

@Composable
private fun MeActionRow(
    icon: ImageVector,
    iconTint: Color,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    testTag: String
) {
    Surface(
        color = CardSurface,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, SubtleBorder),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(14.dp)
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(iconTint.copy(alpha = 0.15f))
            ) {
                Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(22.dp))
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(text = title, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Text(text = subtitle, color = TextSecondary, fontSize = 11.5.sp)
            }
            Icon(Icons.Rounded.ChevronRight, contentDescription = null, tint = TextSecondary)
        }
    }
}
