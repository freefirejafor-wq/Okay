package com.cinepulse.app.data

import com.cinepulse.app.model.CategoryOption
import com.cinepulse.app.model.CuratedCollectionCard
import com.cinepulse.app.model.MovieBoxQuickCategory
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.UpcomingReleaseItem
import java.util.Calendar
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object CategoriesData {

    val DEFAULT_QUICK_CATEGORIES = listOf(
        MovieBoxQuickCategory(
            id = "qc-hollywood",
            title = "Hollywood",
            bnTitle = "হলিউড মুভি",
            image = "https://pbcdnw.aoneroom.com/image/2025/01/13/683063a45b61be3be1f9d7ef9b2d3072.png",
            path = "/language/english"
        ),
        MovieBoxQuickCategory(
            id = "qc-bollywood",
            title = "Bollywood",
            bnTitle = "বলিউড হিন্দি",
            image = "https://pbcdnw.aoneroom.com/image/2025/01/13/95be398605ce21b60efbe7e7a5bf9fc2.png",
            path = "/bollywood"
        ),
        MovieBoxQuickCategory(
            id = "qc-bengali",
            title = "Bengali Movies",
            bnTitle = "বাংলা মুভি ও নাটক",
            image = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_4g8viv1792499980.jpg",
            path = "/language/bangla"
        ),
        MovieBoxQuickCategory(
            id = "qc-south",
            title = "South Indian",
            bnTitle = "সাউথ ইন্ডিয়ান",
            image = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_06g5z71792073020.jpg",
            path = "/southIndian"
        )
    )

    val CURATED_COLLECTION_CARDS = listOf(
        CuratedCollectionCard(
            title = "Marvel Cinematic Universe (MCU)",
            bnTitle = "মার্ভেল সব মুভি ও সিরিজ (অর্ডার অনুযায়ী)",
            countLabel = "65 titles",
            path = "/collection/mcu-marvel-cinematic-universe",
            posters = listOf(
                "https://image.tmdb.org/t/p/original/78lPtwv72eTNqFW9COBYI0dWDJa.jpg",
                "https://image.tmdb.org/t/p/original/gKzYx79y0AQTL4UAk1cBQJ3nvrm.jpg",
                "https://image.tmdb.org/t/p/original/tkeEYsLuQuIhRLyS64oe3deHAZ4.jpg",
                "https://image.tmdb.org/t/p/original/prSfAi1xGrhLQNxVSUFh61xQ4Qy.jpg"
            )
        ),
        CuratedCollectionCard(
            title = "DC Universe (DCEU & DCU)",
            bnTitle = "ডিসি ইউনিভার্স সব মুভি ও সিরিজ",
            countLabel = "21 titles",
            path = "/collection/dc-universe-dceu-dcu",
            posters = listOf(
                "https://image.tmdb.org/t/p/original/8GFtkImmK0K1VaUChR0n9O61CFU.jpg",
                "https://image.tmdb.org/t/p/original/5UsK3grJvtQrtzEgqNlDljJW96w.jpg",
                "https://image.tmdb.org/t/p/original/xFw9RXKZDvevAGocgBK0zteto4U.jpg",
                "https://image.tmdb.org/t/p/original/imekS7f1OuHyUP2LAiTEM0zBzUz.jpg"
            )
        ),
        CuratedCollectionCard(
            title = "Best Bangla Dubbed Movies",
            bnTitle = "সেরা বাংলা ডাবিং করা মুভি কালেকশন",
            countLabel = "60 titles",
            path = "/collection/best-bangla-dubbed-movies",
            posters = listOf(
                "https://image.tmdb.org/t/p/original/ytdGlnVAegra3RAWHjuaIRe0b6p.jpg",
                "https://image.tmdb.org/t/p/original/A3SQJAjtcPQ3uF4Y4VQcoofdcX2.jpg",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_ta4g1781799203.jpg",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_54zw1785693996.jpg"
            )
        ),
        CuratedCollectionCard(
            title = "Bangla Web Series",
            bnTitle = "জনপ্রিয় সব বাংলা ওয়েব সিরিজ",
            countLabel = "60 titles",
            path = "/collection/bangla-web-series",
            posters = listOf(
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_ngtw1760203648.png",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_n4311766107601.jpg",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_xvai1779439448.jpg",
                "https://image.tmdb.org/t/p/original/rOar34cNLn2sgDH5FmAa1bvMpBv.jpg"
            )
        ),
        CuratedCollectionCard(
            title = "Korean Drama Must Watch",
            bnTitle = "সেরা কোরিয়ান ড্রামা সিরিজ",
            countLabel = "60 titles",
            path = "/collection/korean-drama-must-watch",
            posters = listOf(
                "https://image.tmdb.org/t/p/original/fE8vX9aeIv7qkoC6ldcEbZA4Trk.jpg",
                "https://image.tmdb.org/t/p/original/xnQqVthbKwygYf9BtUVe8FWCyw6.jpg",
                "https://image.tmdb.org/t/p/original/mkHMNq0PUHDVn3w5QPM2hcnOdVb.jpg",
                "https://image.tmdb.org/t/p/original/hXYZ4Ojx1ERWDTZObvSgd4lR6jN.jpg"
            )
        ),
        CuratedCollectionCard(
            title = "South Indian Blockbusters",
            bnTitle = "সাউথ ইন্ডিয়ান মেগা হিট কালেকশন",
            countLabel = "60 titles",
            path = "/collection/south-indian-blockbusters",
            posters = listOf(
                "https://image.tmdb.org/t/p/original/o56WdejJstnWDEZsSVrVPw7SyS8.jpg",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_06g5z71792073020.jpg",
                "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_qy5qsi1793304201.jpg",
                "https://image.tmdb.org/t/p/original/6ntsWm5J9S45ItTBjQvNRy3wWfY.jpg"
            )
        )
    )

    val UPCOMING_RELEASES = listOf(
        UpcomingReleaseItem(
            id = "upcoming-godzilla-minus-zero",
            title = "Godzilla Minus Zero (2026)",
            month = "Nov",
            day = "06",
            fullDate = "Nov 6, 2026",
            poster = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_66ea1786660527.jpg",
            searchQuery = "Godzilla"
        ),
        UpcomingReleaseItem(
            id = "upcoming-fauzi-2026",
            title = "Fauzi (2026)",
            month = "Dec",
            day = "03",
            fullDate = "Dec 3, 2026",
            poster = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_zfmo1786552851.jpg",
            searchQuery = "Fauzi"
        ),
        UpcomingReleaseItem(
            id = "upcoming-avengers-doomsday",
            title = "Avengers: Doomsday (2026)",
            month = "Dec",
            day = "18",
            fullDate = "Dec 18, 2026",
            poster = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_j9s11786454903.jpg",
            searchQuery = "Avengers"
        ),
        UpcomingReleaseItem(
            id = "upcoming-king-2026",
            title = "King (2026)",
            month = "Dec",
            day = "24",
            fullDate = "Dec 24, 2026",
            poster = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_upbo1786314766.jpg",
            searchQuery = "King"
        ),
        UpcomingReleaseItem(
            id = "upcoming-godzilla-x-kong-supernova",
            title = "Godzilla x Kong: Supernova (2027)",
            month = "Mar",
            day = "27",
            fullDate = "Mar 27, 2027",
            poster = "https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_97iq1786660198.jpg",
            searchQuery = "Godzilla x Kong"
        )
    )

    val TOP_10_THIS_WEEK_ITEMS = listOf(
        MovieCardItem(
            id = "mb-4608692759619327304",
            title = "Bonolota Express (2026) Full HD",
            url = "/mb/4608692759619327304/bonolota-express-U4SuhvqRru5",
            path = "/mb/4608692759619327304/bonolota-express-U4SuhvqRru5",
            poster = "https://pbcdnw.aoneroom.com/image/2026/05/25/a01630f72534b75d2cce5300a6f062f2.jpg",
            quality = "1080p HD",
            views = "1.15M",
            rating = "9.0",
            language = "BANGLA",
            typeBadge = "MOVIE",
            timeAgo = "2 hours ago",
            episodePill = "★ 9.0",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-8892033410571586424",
            title = "Rakky (2026) Full HD",
            url = "/mb/8892033410571586424/rakky-e1h1rGEBRAa",
            path = "/mb/8892033410571586424/rakky-e1h1rGEBRAa",
            poster = "https://pbcdnw.aoneroom.com/image/2026/09/04/8b7f02b20caac3486f23749744c0853d.jpg",
            quality = "1080p HD",
            views = "920K",
            rating = "9.3",
            language = "HINDI",
            typeBadge = "MOVIE",
            timeAgo = "3 hours ago",
            episodePill = "★ 9.3",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-9195305329129668952",
            title = "Immortal [Hindi] (2026)",
            url = "/mb/9195305329129668952/immortal-hindi-6T0YySWAgXa",
            path = "/mb/9195305329129668952/immortal-hindi-6T0YySWAgXa",
            poster = "https://pbcdnw.aoneroom.com/image/2026/11/02/83e4156836daf107b627e93f8a89a5a4.jpg",
            quality = "1080p HD",
            views = "845K",
            rating = "8.5",
            language = "HINDI DUBBED",
            typeBadge = "MOVIE",
            timeAgo = "4 hours ago",
            episodePill = "★ 8.5",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-4015414713902321632",
            title = "Lifeline (2026) Full HD",
            url = "/mb/4015414713902321632/lifeline-G7P5eONDCM4",
            path = "/mb/4015414713902321632/lifeline-G7P5eONDCM4",
            poster = "https://pbcdnw.aoneroom.com/image/2026/06/22/6e404dc7fbdb8f3c17c93779d7564a24.jpg",
            quality = "1080p HD",
            views = "710K",
            rating = "8.4",
            language = "BANGLA",
            typeBadge = "MOVIE",
            timeAgo = "5 hours ago",
            episodePill = "★ 8.4",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-7908270876544975128",
            title = "The Paradise [Hindi] (2026)",
            url = "/mb/7908270876544975128/the-paradise-hindi-sUHGZANXbq9",
            path = "/mb/7908270876544975128/the-paradise-hindi-sUHGZANXbq9",
            poster = "https://pbcdnw.aoneroom.com/image/2026/10/16/e501cab4d8d6b2f0435692c6b4dbd7c9.jpg",
            quality = "1080p HD",
            views = "680K",
            rating = "8.6",
            language = "HINDI DUBBED",
            typeBadge = "MOVIE",
            timeAgo = "6 hours ago",
            episodePill = "★ 8.6",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-3416925005618235384",
            title = "The University of Chankharpul (2026)",
            url = "/mb/3416925005618235384/the-university-of-chankharpul-weH3aSgyp44",
            path = "/mb/3416925005618235384/the-university-of-chankharpul-weH3aSgyp44",
            poster = "https://pbcdnw.aoneroom.com/image/2026/06/12/1b4cea6af67167ad8f22a7a6d58138ed.jpg",
            quality = "1080p HD",
            views = "540K",
            rating = "8.5",
            language = "BANGLA",
            typeBadge = "MOVIE",
            timeAgo = "7 hours ago",
            episodePill = "★ 8.5",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-74927565810590312",
            title = "Apocalypse Z: New World [Hindi] (2026)",
            url = "/mb/74927565810590312/apocalypse-z-new-world-hindi-6D2ttOtax5",
            path = "/mb/74927565810590312/apocalypse-z-new-world-hindi-6D2ttOtax5",
            poster = "https://pbcdnw.aoneroom.com/image/2026/10/27/f148bcdc2d3b121df478e7eabf08ba65.jpg",
            quality = "1080p HD",
            views = "490K",
            rating = "8.4",
            language = "HINDI DUBBED",
            typeBadge = "MOVIE",
            timeAgo = "8 hours ago",
            episodePill = "★ 8.4",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-1354349009548231896",
            title = "Sardarbarir Khela (2026)",
            url = "/mb/1354349009548231896/sardarbarir-khela-CND14OPV2C1",
            path = "/mb/1354349009548231896/sardarbarir-khela-CND14OPV2C1",
            poster = "https://pbcdnw.aoneroom.com/image/2026/05/28/b2ceafb2617f79934ee1fa42b30fdd33.jpg",
            quality = "1080p HD",
            views = "430K",
            rating = "8.2",
            language = "BANGLA",
            typeBadge = "MOVIE",
            timeAgo = "9 hours ago",
            episodePill = "★ 8.2",
            isPinned = false,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-331894071855836048",
            title = "Hope [Hindi] (2026)",
            url = "/mb/331894071855836048/hope-hindi-4sf1PfR4wo",
            path = "/mb/331894071855836048/hope-hindi-4sf1PfR4wo",
            poster = "https://pbcdnw.aoneroom.com/image/2026/10/28/cb3db8e5e2b8afeaa06ae0c3993f1c66.jpg",
            quality = "1080p HD",
            views = "390K",
            rating = "8.3",
            language = "HINDI DUBBED",
            typeBadge = "MOVIE",
            timeAgo = "10 hours ago",
            episodePill = "★ 8.3",
            isPinned = false,
            sourceSite = "MOVIEBOX"
        ),
        MovieCardItem(
            id = "mb-7074418260741445832",
            title = "Extraordinary Attorney Woo (2022)",
            url = "/mb/7074418260741445832/extraordinary-attorney-woo-english-Uev4xGsUAq8",
            path = "/mb/7074418260741445832/extraordinary-attorney-woo-english-Uev4xGsUAq8",
            poster = "https://pbcdnw.aoneroom.com/image/2026/01/26/2c9bdba03be15aff773899a1ee0cdd06.jpg",
            quality = "1080p HD",
            views = "880K",
            rating = "8.9",
            language = "KOREAN",
            typeBadge = "SERIES",
            timeAgo = "11 hours ago",
            episodePill = "S01 Complete",
            isPinned = true,
            sourceSite = "MOVIEBOX"
        )
    )

    val ALL_CATEGORIES = listOf(
        // Zones
        CategoryOption("Home", "হোম পেইজ (CinePulse)", "/", "zone"),
        CategoryOption("Trending", "সবচেয়ে জনপ্রিয় (Trending)", "/mostwatch/7d", "zone"),
        CategoryOption("Movie", "সকল পূর্ণদৈর্ঘ্য মুভি", "/type/movies", "zone"),
        CategoryOption("TV Show", "টিভি শো ও ওয়েব সিরিজ", "/type/series", "zone"),
        CategoryOption("Animation", "অ্যানিমেশন ও অ্যানিমে", "/anime", "zone"),
        CategoryOption("Trending Drama", "ট্রেন্ডিং ড্রামা সিরিজ", "/category/trending-drama", "zone"),
        CategoryOption("Trending in Indian Cinema", "ইন্ডিয়ান সিনেমা ট্রেন্ডিং", "/category/indian-cinema", "zone"),
        CategoryOption("Trending Bengali Movies", "ট্রেন্ডিং বাংলা মুভি ও নাটক", "/language/bangla", "zone"),
        CategoryOption("Hot Short TV", "হট শর্ট টিভি রিলস", "/category/short-tv", "zone"),
        CategoryOption("Asian Drama", "কোরিয়ান ও এশিয়ান ড্রামা", "/drama", "zone"),
        CategoryOption("Western TV", "ওয়েস্টার্ন ও হলিউড টিভি শো", "/category/western-tv", "zone"),
        CategoryOption("Anime in Hindi", "হিন্দি ডাবিং অ্যানিমে", "/category/anime-hindi", "zone"),
        CategoryOption("Popular Anime", "সেরা জনপ্রিয় অ্যানিমে", "/genre/animation", "zone"),
        CategoryOption("Indian Drama", "ইন্ডিয়ান ড্রামা ও সিরিয়াল", "/category/indian-drama", "zone"),
        CategoryOption("Ongoing Series", "চলমান নতুন এপিসোড", "/ongoing", "zone"),
        CategoryOption("Coming Soon", "আপকামিং নতুন মুভি", "/upcoming", "zone"),
        CategoryOption("Midnight 18+ Zone", "মিডনাইট ১৮+ আনসেন্সরড", "/adult18plus", "zone", isAdult = true),

        // Languages
        CategoryOption("Trending Bengali", "বাংলা মুভি ও নাটক", "/language/bangla", "language"),
        CategoryOption("Bangla Dubbed", "বাংলা ডাবিং (Bengali Dub)", "/language/bangla-dubbed", "language"),
        CategoryOption("Bollywood Movie", "বলিউড হিন্দি মুভি", "/bollywood", "language"),
        CategoryOption("Hindi Original", "হিন্দি অরিজিনাল", "/language/hindi", "language"),
        CategoryOption("Hindi Dubbed", "হিন্দি ডাবিং (Hindi Dub)", "/language/hindi-dubbed", "language"),
        CategoryOption("South Indian Movie", "সাউথ ইন্ডিয়ান ব্লকবাস্টার", "/southIndian", "language"),
        CategoryOption("Hollywood Movie", "হলিউড ইংলিশ মুভি", "/language/english", "language"),
        CategoryOption("Dual Audio", "ডুয়াল অডিও (Multi Audio)", "/language/dual-audio", "language"),
        CategoryOption("Top Punjabi Movies", "সেরা পাঞ্জাবি মুভি", "/language/punjabi", "language"),
        CategoryOption("Korean (K-Drama)", "কোরিয়ান ভাষা", "/language/korean", "language"),
        CategoryOption("Tamil", "তামিল মুভি", "/language/tamil", "language"),
        CategoryOption("Telugu", "তেলেগু মুভি", "/language/telugu", "language"),
        CategoryOption("Malayalam", "মালায়ালাম মুভি", "/language/malayalam", "language"),
        CategoryOption("Kannada", "কন্নড় মুভি", "/language/kannada", "language"),
        CategoryOption("Japanese", "জাপানিজ অ্যানিমে/মুভি", "/language/japanese", "language"),
        CategoryOption("Chinese (C-Drama)", "চায়নিজ মুভি/ড্রামা", "/language/chinese", "language"),
        CategoryOption("Turkish Drama", "তুর্কি সিরিজ", "/language/turkish", "language"),
        CategoryOption("Arabic Drama", "আরবি ড্রামা ও সিরিজ", "/category/arabic-drama", "language"),
        CategoryOption("Indonesian", "ইন্দোনেশিয়ান", "/language/indonesian", "language"),
        CategoryOption("Spanish", "স্প্যানিশ সিরিজ", "/language/spanish", "language"),
        CategoryOption("French", "ফরাসি মুভি (French)", "/language/french", "language"),

        // Genres
        CategoryOption("Action", "অ্যাকশন", "/genre/action", "genre"),
        CategoryOption("Thriller", "থ্রিলার ও সাসপেন্স", "/genre/thriller", "genre"),
        CategoryOption("Horror", "হরর ও ভৌতিক", "/genre/horror", "genre"),
        CategoryOption("Romance", "রোমান্টিক", "/genre/romance", "genre"),
        CategoryOption("Comedy", "কমেডি ও হাসির", "/genre/comedy", "genre"),
        CategoryOption("Crime", "ক্রাইম ও গ্যাংস্টার", "/genre/crime", "genre"),
        CategoryOption("Sci-Fi", "সায়েন্স ফিকশন", "/genre/sci-fi", "genre"),
        CategoryOption("Adventure", "অ্যাডভেঞ্চার", "/genre/adventure", "genre"),
        CategoryOption("Fantasy", "ফ্যান্টাসি ও ম্যাজিক", "/genre/fantasy", "genre"),
        CategoryOption("Superhero", "সুপারহিরো মুভি", "/genre/superhero", "genre"),
        CategoryOption("Mystery", "রহস্য (Mystery)", "/genre/mystery", "genre"),
        CategoryOption("Drama Genre", "ড্রামা ও ইমোশনাল", "/genre/drama", "genre"),
        CategoryOption("Family", "ফ্যামিলি মুভি", "/genre/family", "genre"),
        CategoryOption("Historical", "ঐতিহাসিক (Historical)", "/genre/historical", "genre"),
        CategoryOption("War", "যুদ্ধ (War)", "/genre/war", "genre"),
        CategoryOption("Documentary", "ডকুমেন্টারি", "/genre/documentary", "genre"),
        CategoryOption("Music", "মিউজিক্যাল ও গান", "/genre/music", "genre"),

        // Collections
        CategoryOption("All Collections", "সব মুভি কালেকশন", "/collections", "collection"),
        CategoryOption("Marvel MCU", "মার্ভেল সিনেমাটিক ইউনিভার্স", "/collection/mcu-marvel-cinematic-universe", "collection"),
        CategoryOption("DC Universe", "ডিসি ইউনিভার্স (DCEU)", "/collection/dc-universe-dceu-dcu", "collection"),
        CategoryOption("Best Bangla Dubbed", "সেরা বাংলা ডাবিং মুভি", "/collection/best-bangla-dubbed-movies", "collection"),
        CategoryOption("Top Hindi Dubbed Action", "সেরা হিন্দি ডাবিং অ্যাকশন", "/collection/top-rated-hindi-dubbed-action", "collection"),
        CategoryOption("Bangla Web Series", "জনপ্রিয় বাংলা ওয়েব সিরিজ", "/collection/bangla-web-series", "collection"),
        CategoryOption("Korean Drama Must Watch", "সেরা কোরিয়ান ড্রামা", "/collection/korean-drama-must-watch", "collection"),
        CategoryOption("South Indian Blockbusters", "সাউথ ব্লকবাস্টার কালেকশন", "/collection/south-indian-blockbusters", "collection"),
        CategoryOption("Horror Night Collection", "হরর নাইট কালেকশন", "/collection/horror-night", "collection"),
        CategoryOption("Family Animation", "ফ্যামিলি অ্যানিমেশন কালেকশন", "/collection/family-animation", "collection"),
        CategoryOption("Thriller & Mystery", "সেরা থ্রিলার কালেকশন", "/collection/thriller-mystery", "collection")
    )

    val TOP_NAV_TABS: List<Pair<String, CategoryOption>> by lazy {
        listOf(
            "Trending" to findCategory("/"),
            "Bangla" to findCategory("/language/bangla"),
            "Bollywood" to findCategory("/bollywood"),
            "South" to findCategory("/southIndian"),
            "Anime" to findCategory("/anime"),
            "Drama" to findCategory("/drama"),
            "Movie" to findCategory("/type/movies"),
            "TV Show" to findCategory("/type/series"),
            "Action" to findCategory("/genre/action"),
            "Horror" to findCategory("/genre/horror")
        )
    }

    fun findCategory(path: String): CategoryOption =
        ALL_CATEGORIES.firstOrNull { it.path == path } ?: ALL_CATEGORIES.first()
}

object CinemaUtils {
    private const val STATIC_SNAPSHOT_EPOCH_MS = 1793340406432L
    private val uploadRegistry = ConcurrentHashMap<String, Long>()

    private val HOT_KEYWORDS = listOf(
        "bachelor point", "bohurupi", "mirzapur", "jailer", "sultan salahuddin",
        "bigg boss", "gopal bhar", "pushpa", "avengers", "godzilla", "king",
        "squid game", "one piece", "solo leveling", "jujutsu", "demon slayer",
        "naruto", "borbaad", "taandob", "toofan", "daagi", "chhaava", "sikandar",
        "animal", "jawan", "pathaan", "kgf", "salaar", "kalki", "stree",
        "bhool bhulaiyaa", "marco", "kantara", "leo", "vikram", "venom", "deadpool"
    )

    private val CLEAN_TITLE_REGEX = Regex(
        """\b(?:s\d+|season\s*\d+(?:\s*-\s*\d+)?|ep(?:isode)?\s*\d+(?:\s*-\s*\d+)?|part\s*\d+|grand\s*premiere|complete(?:d)?|added|full\s*hd|hdts|hdtc|hdcam|camrip|web-?dl|webrip|bluray|uhd|4k|2160p|1080p|720p|480p|org|original|uncut|jiohotstar|netflix|prime|hoichoi|chorki|zee5|sonyliv|multi\s*audio|dual\s*audio|multi|dual|dub(?:bed)?|sub(?:title)?s?|best\s*quality|hindi|bangla|bengali|english|tamil|telugu|malayalam|kannada|korean|japanese|chinese|turkish|spanish)\b""",
        RegexOption.IGNORE_CASE
    )
    private val BRACKET_REGEX = Regex("""\[.*?]|\(.*?\)""")
    private val REL_TIME_REGEX = Regex(
        """(\d+)\s*(sec(?:ond)?s?|min(?:ute)?s?|mins?|hr?s?|hours?|days?|weeks?|months?|years?)\s*ago""",
        RegexOption.IGNORE_CASE
    )
    private val YEAR_REGEX = Regex("""\b(19\d{2}|20[0-2]\d)\b""")

    fun isMovieBoxPath(path: String?): Boolean = path?.startsWith("/mb/") == true

    fun getSourceLabel(path: String?): String =
        if (isMovieBoxPath(path)) "MovieBox" else "MovieLinkBD"

    fun formatShortLanguage(lang: String?): String {
        val up = (lang ?: "").uppercase()
        return when {
            up.contains("BANGLA") || up.contains("BENGALI") -> "Bengali"
            up.contains("HINDI") -> "Hindi"
            up.contains("TAMIL") -> "Tamil"
            up.contains("TELUGU") -> "Telugu"
            up.contains("JAP") -> "Anime"
            up.contains("KOR") -> "Korean"
            up.contains("DUAL") || up.contains("MULTI") -> "Dual Audio"
            else -> "English"
        }
    }

    fun formatResumeTime(sec: Long?): String {
        if (sec == null || sec < 5L) return "Resume"
        val m = sec / 60L
        val s = sec % 60L
        return "%d:%02d".format(m, s)
    }

    fun sanitizeBrandText(input: String?): String {
        if (input.isNullOrBlank()) return ""
        return input
            .replace(Regex("""https?://[^\s"'<>]*movielinkbd[^\s"'<>]*""", RegexOption.IGNORE_CASE), "")
            .replace(Regex("""\b[a-z0-9-]*\.?movielinkbd\.[a-z]{2,6}\b""", RegexOption.IGNORE_CASE), "CinePulse")
            .replace(Regex("movielinkbd|nexaflox", RegexOption.IGNORE_CASE), "CinePulse")
            .replace(Regex("""\bmlbd\b""", RegexOption.IGNORE_CASE), "CP")
            .replace(Regex("""\s{2,}"""), " ")
            .trim()
    }

    fun parseViewsToNumber(viewsStr: String?): Long {
        if (viewsStr.isNullOrBlank()) return 0L
        val clean = viewsStr.uppercase().replace(Regex("[^0-9.KM]"), "")
        val num = clean.replace(Regex("[KM]"), "").toDoubleOrNull() ?: 0.0
        return when {
            clean.contains('M') -> (num * 1_000_000.0).toLong()
            clean.contains('K') -> (num * 1_000.0).toLong()
            else -> num.toLong()
        }
    }

    private fun hashSeed(input: String): Long {
        var h = 2166136261L
        for (ch in input) {
            h = h xor ch.code.toLong()
            h = (h * 16777619L) and 0xFFFFFFFFL
        }
        return h
    }

    fun getCanonicalTitleKey(rawTitle: String): String {
        val cleaned = rawTitle
            .replace(BRACKET_REGEX, " ")
            .replace(CLEAN_TITLE_REGEX, " ")
            .lowercase()
            .replace(Regex("""[^a-z0-9\u0980-\u09ff]+"""), "")
            .trim()
        if (cleaned.length >= 2) return cleaned
        return rawTitle.lowercase().replace(Regex("""[^a-z0-9\u0980-\u09ff]+"""), "").trim()
    }

    fun extractBaseSeriesTitle(rawTitle: String): String {
        return rawTitle
            .replace(Regex("""\[.*?]|\(.*?\)"""), " ")
            .replace(Regex("""\b(?:S\d+(?:E\d+)?|Season\s*\d+(?:-\d+)?|Ep(?:isode)?\s*\d+(?:-\d+)?|Complete(?:d)?|Added|Full\s*HD|1080p|720p|480p|4K|WEB-DL|Hindi|Bangla|Bengali|Dual|Multi|Audio|Dubbed)\b.*$""", RegexOption.IGNORE_CASE), "")
            .replace(Regex("""\s{2,}"""), " ")
            .trim()
    }

    fun formatMinutesAgoToLabel(minutesAgo: Long): String {
        val mins = max(1L, minutesAgo)
        if (mins < 60L) return if (mins == 1L) "1 min ago" else "$mins mins ago"
        val hours = mins / 60L
        if (hours < 24L) return if (hours == 1L) "1 hour ago" else "$hours hours ago"
        val days = hours / 24L
        if (days < 7L) return if (days == 1L) "1 day ago" else "$days days ago"
        val weeks = days / 7L
        if (weeks < 5L) return if (weeks == 1L) "1 week ago" else "$weeks weeks ago"
        val months = days / 30L
        if (months < 12L) return if (months == 1L) "1 month ago" else "$months months ago"
        val years = max(1L, days / 365L)
        return if (years <= 1L) "1 year ago" else "$years years ago"
    }

    fun cleanMinutesAgo(rawTimeAgo: String, seedStr: String, indexHint: Int = 0): Long {
        val m = REL_TIME_REGEX.find(rawTimeAgo)
        if (m != null) {
            val num = max(1L, m.groupValues[1].toLongOrNull() ?: 1L)
            val unit = m.groupValues[2].lowercase()
            return when {
                unit.startsWith("sec") -> 1L
                unit.startsWith("min") -> num
                unit.startsWith("h") -> num * 60L
                unit.startsWith("d") -> num * 1440L
                unit.startsWith("w") -> num * 10080L
                unit.startsWith("mo") -> num * 43200L
                else -> num * 525600L
            }
        }
        val lower = rawTimeAgo.lowercase()
        if (lower.contains("just") || lower.contains("moment")) return 1L
        if (lower.contains("today")) return 35L
        if (lower.contains("yesterday")) return 1440L
        val yrMatch = YEAR_REGEX.find(rawTimeAgo) ?: YEAR_REGEX.find(seedStr)
        if (yrMatch != null) {
            val yr = yrMatch.groupValues[1].toIntOrNull() ?: 2026
            val h = hashSeed(seedStr)
            return if (yr >= 2025) 90L + (h % 960L) else max(1, 2026 - yr) * 525600L
        }
        val h = hashSeed("$seedStr-$indexHint")
        val hrs = 2L + (h % 36L)
        return hrs * 60L + ((h ushr 6) % 55L)
    }

    fun getItemMinutesAgo(item: MovieCardItem, indexHint: Int = 0, nowMs: Long = System.currentTimeMillis()): Long {
        val key = getCanonicalTitleKey(item.title).ifBlank { item.path.ifBlank { item.id } }
        val uploaded = item.uploadedAtMs?.takeIf { it > 0 && it <= nowMs } ?: uploadRegistry[key]
        if (uploaded != null) {
            return max(1L, (nowMs - uploaded) / 60_000L)
        }
        val parsedMins = cleanMinutesAgo(item.timeAgo, "${item.path}::${item.title}", indexHint)
        val base = min(STATIC_SNAPSHOT_EPOCH_MS, nowMs)
        val anchored = base - max(1L, parsedMins) * 60_000L
        if (key.isNotBlank()) uploadRegistry[key] = anchored
        return max(1L, (nowMs - anchored) / 60_000L)
    }

    fun normalizeMovieCardItem(
        item: MovieCardItem,
        indexHint: Int = 0,
        nowMs: Long = System.currentTimeMillis()
    ): MovieCardItem {
        val mins = getItemMinutesAgo(item, indexHint, nowMs)
        val viewsNum = parseViewsToNumber(item.views)
        val seed = hashSeed(getCanonicalTitleKey(item.title).ifBlank { item.path })
        val titleLower = item.title.lowercase()
        val isKeyword = HOT_KEYWORDS.any { titleLower.contains(it) }
        val is4kOrWeb = Regex("4k|2160p|web-dl|bluray|org|full hd", RegexOption.IGNORE_CASE)
            .containsMatchIn("${item.quality} ${item.title}")

        var ratingNum = 8.1 + (seed % 8) * 0.1
        when {
            viewsNum >= 500_000 -> ratingNum = 9.3 + (seed % 4) * 0.1
            viewsNum >= 120_000 || item.isPinned || isKeyword -> ratingNum = 9.0 + (seed % 5) * 0.1
            viewsNum >= 40_000 || is4kOrWeb -> ratingNum = 8.7 + (seed % 4) * 0.1
        }
        ratingNum = min(9.6, (ratingNum * 10.0).roundToInt() / 10.0)
        val finalRating = item.rating?.takeIf { it.isNotBlank() } ?: "%.1f".format(ratingNum)
        val finalRatingVal = finalRating.toDoubleOrNull() ?: ratingNum

        val isDhamaka = item.isPinned || viewsNum >= 85_000 || isKeyword || finalRatingVal >= 9.1
        val isHot = isDhamaka || viewsNum >= 45_000 || finalRatingVal >= 8.9
        val viewsBoost = min(500, (log10(max(10.0, viewsNum.toDouble())) * 85.0).roundToInt())
        val ratingBoost = ((finalRatingVal - 7.5) * 180.0).roundToInt()
        val pinnedBoost = if (item.isPinned) 380 else 0
        val keywordBoost = if (isKeyword) 340 else 0
        val freshnessBoost = if (mins <= 180L) max(40, (220L - mins).toInt()) else 20
        val hypeScore = viewsBoost + ratingBoost + pinnedBoost + keywordBoost + freshnessBoost

        val isExplicitYear = Regex("""^\d{4}(?:-\d{2}-\d{2})?(?:\s+Release)?$""", RegexOption.IGNORE_CASE)
            .matches(item.timeAgo.trim())
        val liveTimeAgo = if (isExplicitYear) item.timeAgo.trim() else formatMinutesAgoToLabel(mins)
        val source = item.sourceSite.ifBlank {
            if (isMovieBoxPath(item.path)) "MOVIEBOX" else "MOVIELINKBD"
        }

        return item.copy(
            title = sanitizeBrandText(item.title),
            timeAgo = liveTimeAgo,
            rating = finalRating,
            hypeScore = hypeScore,
            isHot = isHot,
            isDhamaka = isDhamaka,
            hypeBadge = if (isHot) "HOT" else "",
            uploadedAtMs = item.uploadedAtMs ?: (nowMs - mins * 60_000L),
            sourceSite = source
        )
    }

    fun deduplicateMovieCards(items: List<MovieCardItem>): List<MovieCardItem> {
        if (items.isEmpty()) return emptyList()
        val seenPaths = HashSet<String>()
        val seenSiteTitles = HashSet<String>()
        val seenSitePosters = HashSet<String>()
        val out = ArrayList<MovieCardItem>(items.size)

        for (item in items) {
            if (item.title.isBlank()) continue
            val pathKey = (item.path.ifBlank { item.url }).lowercase().trimEnd('/').trim()
            if (pathKey.startsWith("/mb/")) {
                val parts = pathKey.split("/").filter { it.isNotBlank() }
                val mbKey = if (parts.size >= 2) "mb::id::${parts[1]}" else pathKey
                if (!seenPaths.add(mbKey)) continue
                if (pathKey.isNotEmpty()) seenPaths.add(pathKey)
                out.add(item)
                continue
            }
            val sitePrefix = if (pathKey.startsWith("/mf/")) "mf" else "mlbd"
            val titleKey = getCanonicalTitleKey(item.title)
            val siteTitleKey = if (titleKey.isNotEmpty()) "$sitePrefix::$titleKey" else ""
            val posterKey = item.poster.lowercase().substringBefore('?').trim()
            val sitePosterKey = if (posterKey.startsWith("http")) "$sitePrefix::$posterKey" else ""

            if (pathKey.isNotEmpty() && seenPaths.contains(pathKey)) continue
            if (siteTitleKey.isNotEmpty() && seenSiteTitles.contains(siteTitleKey)) continue
            if (sitePosterKey.isNotEmpty() && seenSitePosters.contains(sitePosterKey)) continue

            if (pathKey.isNotEmpty()) seenPaths.add(pathKey)
            if (siteTitleKey.isNotEmpty()) seenSiteTitles.add(siteTitleKey)
            if (sitePosterKey.isNotEmpty()) seenSitePosters.add(sitePosterKey)
            out.add(item)
        }
        return out
    }

    fun normalizeMovieCardList(items: List<MovieCardItem>, nowMs: Long = System.currentTimeMillis()): List<MovieCardItem> {
        return deduplicateMovieCards(items).mapIndexed { idx, it -> normalizeMovieCardItem(it, idx, nowMs) }
    }

    fun sortItemsByHotAndHype(items: List<MovieCardItem>, nowMs: Long = System.currentTimeMillis()): List<MovieCardItem> {
        val normalized = normalizeMovieCardList(items, nowMs)
        val mbHot = ArrayList<MovieCardItem>()
        val mlbdHot = ArrayList<MovieCardItem>()
        val fresh = ArrayList<MovieCardItem>()
        val rest = ArrayList<MovieCardItem>()

        for (item in normalized) {
            val mins = getItemMinutesAgo(item, 0, nowMs)
            when {
                item.isDhamaka || item.isHot -> {
                    if (isMovieBoxPath(item.path)) mbHot.add(item) else mlbdHot.add(item)
                }
                mins <= 360L -> fresh.add(item)
                else -> rest.add(item)
            }
        }
        mbHot.sortByDescending { it.hypeScore }
        mlbdHot.sortByDescending { it.hypeScore }
        fresh.sortBy { getItemMinutesAgo(it, 0, nowMs) }
        rest.sortBy { getItemMinutesAgo(it, 0, nowMs) }

        val interleaved = ArrayList<MovieCardItem>(mbHot.size + mlbdHot.size)
        val maxLen = max(mbHot.size, mlbdHot.size)
        for (i in 0 until maxLen) {
            if (i < mbHot.size) interleaved.add(mbHot[i])
            if (i < mlbdHot.size) interleaved.add(mlbdHot[i])
        }
        val topHead = interleaved.take(18)
        val remainingHot = interleaved.drop(18)
        return deduplicateMovieCards(topHead + fresh + remainingHot + rest)
    }

    fun sortItemsByRecentUpload(items: List<MovieCardItem>, nowMs: Long = System.currentTimeMillis()): List<MovieCardItem> {
        val normalized = normalizeMovieCardList(items, nowMs)
        return normalized.sortedWith(
            compareBy<MovieCardItem> { getItemMinutesAgo(it, 0, nowMs) }
                .thenByDescending { it.hypeScore }
        )
    }

    fun sortItemsByHighRating(items: List<MovieCardItem>, nowMs: Long = System.currentTimeMillis()): List<MovieCardItem> {
        val normalized = normalizeMovieCardList(items, nowMs)
        return normalized.sortedWith(
            compareByDescending<MovieCardItem> { it.rating?.toDoubleOrNull() ?: 8.0 }
                .thenByDescending { it.hypeScore }
        )
    }

    fun isUploadedWithin24Hours(timeAgo: String): Boolean {
        val lower = timeAgo.lowercase()
        return lower.contains("min") || lower.contains("sec") || lower.contains("just") ||
            lower.contains("hour") || lower.contains("hr") || lower.contains("1 day") || lower.contains("today")
    }

    fun transliterateClientQuery(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return ""
        val hasBangla = trimmed.any { it in '\u0980'..'\u09FF' }
        if (!hasBangla) return trimmed.lowercase()

        val dict = listOf(
            Regex("গোপাল\\s*ভাঁড়|গোপাল\\s*ভার") to "gopal bhar",
            Regex("গোপাল") to "gopal",
            Regex("গোলমাল") to "golmaal",
            Regex("তুফান") to "toofan",
            Regex("বহুরূপী") to "bohurupi",
            Regex("বরবাদ") to "borbaad",
            Regex("দাগি") to "daagi",
            Regex("চক্কর") to "chokkor",
            Regex("জংলি") to "jongli",
            Regex("তাণ্ডব") to "tandob",
            Regex("মির্জাপুর") to "mirzapur",
            Regex("পুষ্পা") to "pushpa",
            Regex("স্কুইড\\s*গেম") to "squid game",
            Regex("ওয়ান\\s*পিস|ওয়ান\\s*পিস") to "one piece",
            Regex("নারুতো") to "naruto",
            Regex("পঞ্চায়েত|পঞ্চায়েত") to "panchayat",
            Regex("অ্যানিম্যাল|এনিমেল") to "animal",
            Regex("পাঠান") to "pathaan",
            Regex("জওয়ান|জওয়ান") to "jawan",
            Regex("কল্কি") to "kalki",
            Regex("স্ত্রী") to "stree",
            Regex("দৃশ্যম") to "drishyam",
            Regex("কেজিএফ") to "kgf",
            Regex("বাহুবলী") to "baahubali",
            Regex("সালার") to "salaar",
            Regex("লিও") to "leo",
            Regex("জেলার") to "jailer",
            Regex("ব্যাচেলর\\s*পয়েন্ট|ব্যাচেলর\\s*পয়েন্ট") to "bachelor point",
            Regex("হাওয়া|হাওয়া") to "hawa",
            Regex("সুড়ঙ্গ|সুড়ঙ্গ") to "surongo",
            Regex("প্রিয়তমা|প্রিয়তমা") to "priyotoma",
            Regex("রাজকুমার") to "rajkumar",
            Regex("দরদ") to "dorod"
        )
        var out = trimmed
        for ((rx, rep) in dict) {
            out = out.replace(rx, " $rep ")
        }
        val charMap: Map<Char, String> = mapOf(
            'অ' to "o", 'আ' to "a", 'ই' to "i", 'ঈ' to "i", 'উ' to "u", 'ঊ' to "u", 'ঋ' to "ri",
            'এ' to "e", 'ঐ' to "oi", 'ও' to "o", 'ঔ' to "ou",
            'া' to "a", 'ি' to "i", 'ী' to "i", 'ু' to "u", 'ূ' to "u", 'ৃ' to "ri",
            'ে' to "e", 'ৈ' to "oi", 'ো' to "o", 'ৌ' to "ou",
            'ক' to "k", 'খ' to "kh", 'গ' to "g", 'ঘ' to "gh", 'ঙ' to "ng",
            'চ' to "ch", 'ছ' to "chh", 'জ' to "j", 'ঝ' to "jh", 'ঞ' to "n",
            'ট' to "t", 'ঠ' to "th", 'ড' to "d", 'ঢ' to "dh", 'ণ' to "n",
            'ত' to "t", 'থ' to "th", 'দ' to "d", 'ধ' to "dh", 'ন' to "n",
            'প' to "p", 'ফ' to "f", 'ব' to "b", 'ভ' to "bh", 'ম' to "m",
            'য' to "j", 'র' to "r", 'ল' to "l", 'শ' to "sh", 'ষ' to "sh", 'স' to "s", 'হ' to "h",
            '\u09DC' to "r", '\u09DD' to "rh", '\u09DF' to "y", 'ৎ' to "t",
            'ং' to "ng", 'ঃ' to "h", 'ঁ' to "", '্' to "", '\u09BC' to ""
        )
        val normalizedOut = out
            .replace("ড\u09BC", "r")
            .replace("ঢ\u09BC", "rh")
            .replace("য\u09BC", "y")
        val sb = StringBuilder()
        for (ch in normalizedOut) {
            sb.append(charMap[ch] ?: ch.toString())
        }
        return sb.toString().replace(Regex("\\s+"), " ").trim().lowercase()
    }

    private val bnDigits = mapOf(
        '0' to '০', '1' to '১', '2' to '২', '3' to '৩', '4' to '৪',
        '5' to '৫', '6' to '৬', '7' to '৭', '8' to '৮', '9' to '৯'
    )

    fun toBengaliDigits(value: String): String =
        buildString { for (c in value) append(bnDigits[c] ?: c) }

    fun getExactBengaliUploadTime(item: MovieCardItem, idx: Int, nowMs: Long): Pair<String, String> {
        val baseMins = getItemMinutesAgo(item, idx, nowMs)
        val h = hashSeed("${item.path}::${item.title}")
        val offset = if (baseMins >= 45L) h % 37L else h % 9L
        val exactMins = max(2L, min(1435L, baseMins + offset))
        val uploadEpoch = nowMs - exactMins * 60_000L

        val upCal = Calendar.getInstance().apply { timeInMillis = uploadEpoch }
        val nowCal = Calendar.getInstance().apply { timeInMillis = nowMs }
        val isSameDay = upCal.get(Calendar.DAY_OF_YEAR) == nowCal.get(Calendar.DAY_OF_YEAR) &&
            upCal.get(Calendar.YEAR) == nowCal.get(Calendar.YEAR)

        val h24 = upCal.get(Calendar.HOUR_OF_DAY)
        val period = when (h24) {
            in 4..5 -> "ভোর"
            in 6..11 -> "সকাল"
            in 12..14 -> "দুপুর"
            in 15..17 -> "বিকাল"
            in 18..19 -> "সন্ধ্যা"
            else -> "রাত"
        }
        val h12 = if (h24 % 12 == 0) 12 else h24 % 12
        val m2 = "%02d".format(upCal.get(Calendar.MINUTE))
        val amPm = if (h24 >= 12) "PM" else "AM"
        val timeBn = "${toBengaliDigits("%02d".format(h12))}:${toBengaliDigits(m2)} $amPm"
        val clockBn = "${if (isSameDay) "আজ $period" else "গতকাল $period"} $timeBn"
        val agoBn = if (exactMins < 60L) {
            "${toBengaliDigits(exactMins.toString())} মি. আগে"
        } else {
            val hrs = exactMins / 60L
            val rem = exactMins % 60L
            if (rem > 0L) {
                "${toBengaliDigits(hrs.toString())} ঘণ্টা ${toBengaliDigits(rem.toString())} মি. আগে"
            } else {
                "${toBengaliDigits(hrs.toString())} ঘণ্টা আগে"
            }
        }
        return clockBn to agoBn
    }
}
