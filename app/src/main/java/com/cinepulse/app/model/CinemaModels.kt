package com.cinepulse.app.model

import kotlinx.serialization.Serializable

@Serializable
enum class WatchlistFolder(val id: String, val label: String) {
    FAVORITES("favorites", "Favorites"),
    WATCH_LATER("watch_later", "Watch Later"),
    ANIME_SERIES("anime_series", "Series & Anime");

    companion object {
        fun fromId(id: String?): WatchlistFolder =
            entries.firstOrNull { it.id == id } ?: FAVORITES
    }
}

@Serializable
data class MovieCardItem(
    val id: String,
    val title: String,
    val url: String = "",
    val path: String,
    val poster: String = "",
    val previewImage: String? = null,
    val description: String? = null,
    val country: String? = null,
    val sportGenre: String? = null,
    val quality: String = "HD",
    val views: String = "2.4K",
    val language: String = "MULTI",
    val typeBadge: String = "MOVIE",
    val timeAgo: String = "Recently added",
    val episodePill: String = "",
    val isPinned: Boolean = false,
    val isAdult: Boolean = false,
    val folder: String? = null,
    val rating: String? = null,
    val hypeScore: Int = 0,
    val isHot: Boolean = false,
    val isDhamaka: Boolean = false,
    val hypeBadge: String = "",
    val uploadedAtMs: Long? = null,
    val sourceSite: String = ""
)

@Serializable
data class StreamSource(
    val id: String,
    val quality: Int = 720,
    val qualityLabel: String = "720p",
    val audio: String = "Multi Audio",
    val audioLanguages: List<String> = emptyList(),
    val provider: String = "CinePulse Cloud",
    val url: String = "",
    val downloadUrl: String = "",
    val type: String = "mp4",
    val name: String = "",
    val screenshot: String? = null,
    val referer: String? = null,
    val sizeLabel: String? = null
)

@Serializable
data class EpisodeItem(
    val id: String,
    val label: String,
    val number: Int? = null,
    val rangeStart: Int? = null,
    val rangeEnd: Int? = null,
    val season: Int? = null,
    val kind: String = "movie",
    val sources: List<StreamSource> = emptyList()
)

@Serializable
data class DirectDownloadButton(
    val label: String,
    val url: String,
    val quality: String = "HD",
    val size: String = ""
)

@Serializable
data class CastMember(
    val name: String,
    val role: String = "Cast",
    val photo: String = "",
    val url: String = ""
)

@Serializable
data class MovieDubOption(
    val id: String,
    val label: String,
    val lanCode: String = "",
    val path: String,
    val active: Boolean = false
)

@Serializable
data class CommunityScore(
    val recommendedPercent: Int = 92,
    val totalVotes: Int = 420,
    val verdict: String = "CinePulse HD Verified"
)

@Serializable
data class MovieDetailData(
    val title: String,
    val url: String,
    val poster: String = "",
    val backdrop: String? = null,
    val qualityNote: String = "1080p Full HD Stream",
    val typeBadge: String = "MOVIE",
    val language: String = "Multi Audio",
    val quality: String = "WEB-DL",
    val genre: String = "Cinema, Entertainment",
    val resolution: String = "1080p | 720p | 480p",
    val releaseDate: String = "2026",
    val storyline: String = "",
    val youtubeTrailerId: String = "",
    val screenshots: List<String> = emptyList(),
    val episodes: List<EpisodeItem> = emptyList(),
    val downloadButtons: List<DirectDownloadButton> = emptyList(),
    val cast: List<CastMember> = emptyList(),
    val relatedSeasons: List<MovieCardItem> = emptyList(),
    val dubs: List<MovieDubOption> = emptyList(),
    val uploadedBy: String = "CinePulse Official",
    val communityScore: CommunityScore? = null
)

@Serializable
data class CategoryOption(
    val label: String,
    val bnLabel: String,
    val path: String,
    val group: String, // zone, language, genre, collection
    val isAdult: Boolean = false
)

@Serializable
data class WatchProgressItem(
    val movie: MovieCardItem,
    val episodeId: String? = null,
    val episodeIdx: Int? = null,
    val episodeLabel: String? = null,
    val quality: Int? = null,
    val audio: String? = null,
    val updatedAt: Long = System.currentTimeMillis(),
    val progressSeconds: Long = 0L,
    val durationSeconds: Long = 0L
)

@Serializable
data class UserMovieRequest(
    val id: String,
    val title: String,
    val type: String = "MOVIE",
    val language: String = "Bangla Dubbed",
    val notes: String = "",
    val status: String = "Queued",
    val createdAt: Long = System.currentTimeMillis()
)

@Serializable
data class MovieBoxQuickCategory(
    val id: String,
    val title: String,
    val bnTitle: String,
    val image: String,
    val path: String
)

@Serializable
data class MovieBoxHomeShelf(
    val id: String,
    val title: String,
    val bnTitle: String,
    val categoryPath: String,
    val badge: String? = null,
    val items: List<MovieCardItem> = emptyList()
)

@Serializable
data class MovieBoxHomePayload(
    val banners: List<MovieCardItem> = emptyList(),
    val quickCategories: List<MovieBoxQuickCategory> = emptyList(),
    val sections: List<MovieBoxHomeShelf> = emptyList()
)

@Serializable
data class UpcomingReleaseItem(
    val id: String,
    val title: String,
    val month: String,
    val day: String,
    val fullDate: String,
    val poster: String,
    val searchQuery: String
)

@Serializable
data class CuratedCollectionCard(
    val title: String,
    val bnTitle: String,
    val countLabel: String,
    val path: String,
    val posters: List<String>
)

data class SubtitleCue(
    val startMs: Long,
    val endMs: Long,
    val text: String,
    val originalText: String = text,
    val translated: Boolean = false
)

data class AvailableSubtitleTrack(
    val id: String,
    val url: String,
    val lang: String,
    val label: String,
    val releaseName: String,
    val isBanglaNative: Boolean = false
)

data class AutoSubtitleResult(
    val cues: List<SubtitleCue>,
    val sourceLabel: String,
    val language: String,
    val availableTracks: List<AvailableSubtitleTrack>,
    val activeTrackIndex: Int,
    val matchedImdbId: String? = null
)

data class NodeHealthResult(
    val id: String,
    val name: String,
    val domain: String,
    val latencyMs: Long,
    val online: Boolean
)

@Serializable
data class WatchlistBackupPayload(
    val version: Int = 1,
    val exportedAt: Long = System.currentTimeMillis(),
    val watchlist: List<MovieCardItem> = emptyList(),
    val continueWatching: List<WatchProgressItem> = emptyList()
)

enum class MainTab {
    BROWSE,
    CATEGORIES,
    WATCHLIST,
    ME
}

enum class SourceFilter(val id: String, val label: String) {
    ALL("ALL", "All Sources"),
    MOVIEBOX("MOVIEBOX", "MovieBox"),
    MOVIELINKBD("MOVIELINKBD", "MovieLinkBD")
}

enum class AudioFilter(val id: String, val label: String) {
    ALL("ALL", "All Audio"),
    BANGLA("BANGLA", "Bengali"),
    HINDI("HINDI", "Hindi"),
    DUAL("DUAL", "Dual Audio"),
    SUB("SUB", "Anime / Sub")
}

enum class QualityFilter(val id: String, val label: String) {
    ALL("ALL", "All Quality"),
    UHD_4K("4K", "4K UHD"),
    FHD_1080("1080P", "1080p FHD"),
    WEBDL("WEBDL", "WEB-DL"),
    HDTC("HDTC", "HDTC")
}

enum class SortOption(val id: String, val label: String) {
    HOT_HYPE("HOT_HYPE", "Hot & New"),
    LATEST("LATEST", "Latest Upload"),
    RATING("RATING", "Top Rated"),
    VIEWS("VIEWS", "Most Popular"),
    TITLE("TITLE", "A–Z")
}

enum class SearchTabFilter(val id: String, val label: String) {
    ALL("ALL", "All"),
    MOVIE_SERIES("MOVIE_SERIES", "Movie/Series"),
    SHORT_TV("SHORT_TV", "ShortTV"),
    MUSIC("MUSIC", "Music")
}
