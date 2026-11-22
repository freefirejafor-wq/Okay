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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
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
import com.cinepulse.app.data.CategoriesData
import com.cinepulse.app.model.CategoryOption
import com.cinepulse.app.ui.theme.CardSurface
import com.cinepulse.app.ui.theme.CrimsonPrimary
import com.cinepulse.app.ui.theme.EmeraldMint
import com.cinepulse.app.ui.theme.ObsidianBg
import com.cinepulse.app.ui.theme.SubtleBorder
import com.cinepulse.app.ui.theme.TextPrimary
import com.cinepulse.app.ui.theme.TextSecondary

@Composable
fun ExploreScreen(
    activeCategoryPath: String,
    onSelectCategory: (CategoryOption) -> Unit,
    onSelectCategoryPath: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val zones = remember { CategoriesData.ALL_CATEGORIES.filter { it.group == "zone" } }
    val languages = remember { CategoriesData.ALL_CATEGORIES.filter { it.group == "language" } }
    val genres = remember { CategoriesData.ALL_CATEGORIES.filter { it.group == "genre" } }
    val collections = remember { CategoriesData.ALL_CATEGORIES.filter { it.group == "collection" } }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentPadding = PaddingValues(top = 14.dp, bottom = 110.dp)
    ) {
        item {
            Column(modifier = Modifier.padding(horizontal = 14.dp)) {
                Text(
                    text = "Explore Cinema Hub",
                    color = TextPrimary,
                    style = MaterialTheme.typography.headlineSmall
                )
                Text(
                    text = "৫৫+ ক্যাটাগরি, ভাষা, জনরা এবং স্পেশাল ফ্র্যাঞ্চাইজি কালেকশন",
                    color = TextSecondary,
                    fontSize = 12.sp
                )
            }
            Spacer(Modifier.height(14.dp))
        }

        // Visual Curated Collections Cards
        item {
            Text(
                text = "Curated Mega Collections",
                color = EmeraldMint,
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
            )
            LazyRow(
                contentPadding = PaddingValues(horizontal = 14.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(CategoriesData.CURATED_COLLECTION_CARDS, key = { it.path }) { card ->
                    Surface(
                        color = CardSurface,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, SubtleBorder),
                        modifier = Modifier
                            .width(235.dp)
                            .clickable { onSelectCategoryPath(card.path) }
                            .testTag("collection_card_${card.title.take(12)}")
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                card.posters.take(4).forEach { img ->
                                    AsyncImage(
                                        model = img,
                                        contentDescription = card.title,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(72.dp)
                                            .clip(RoundedCornerShape(6.dp))
                                    )
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = card.title,
                                color = TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${card.bnTitle} · ${card.countLabel}",
                                color = TextSecondary,
                                fontSize = 11.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
        }

        item { CategoryGroupSection("Featured Zones · স্পেশাল জোন", zones, activeCategoryPath, onSelectCategory) }
        item { CategoryGroupSection("Languages & Audio Dubs · ভাষা অনুযায়ী", languages, activeCategoryPath, onSelectCategory) }
        item { CategoryGroupSection("Movie & Anime Genres · জনরা", genres, activeCategoryPath, onSelectCategory) }
        item { CategoryGroupSection("Franchises & Collections · কালেকশন", collections, activeCategoryPath, onSelectCategory) }
    }
}

@Composable
private fun CategoryGroupSection(
    title: String,
    categories: List<CategoryOption>,
    activePath: String,
    onSelect: (CategoryOption) -> Unit
) {
    Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)) {
        Text(
            text = title,
            color = TextPrimary,
            style = MaterialTheme.typography.titleMedium
        )
        Spacer(Modifier.height(8.dp))
        val rows = categories.chunked(2)
        rows.forEach { pair ->
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 8.dp)
            ) {
                pair.forEach { cat ->
                    val selected = cat.path == activePath
                    Surface(
                        color = when {
                            selected -> CrimsonPrimary.copy(alpha = 0.22f)
                            cat.isAdult -> Color(0xFF2B1218)
                            else -> CardSurface
                        },
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(
                            1.dp,
                            when {
                                selected -> CrimsonPrimary
                                cat.isAdult -> Color(0xFF7F1D1D)
                                else -> SubtleBorder
                            }
                        ),
                        modifier = Modifier
                            .weight(1f)
                            .clickable { onSelect(cat) }
                            .testTag("explore_cat_${cat.path.replace("/", "_")}")
                    ) {
                        Column(modifier = Modifier.padding(11.dp)) {
                            Text(
                                text = cat.label,
                                color = if (cat.isAdult) Color(0xFFFCA5A5) else TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = cat.bnLabel,
                                color = TextSecondary,
                                fontSize = 11.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}
