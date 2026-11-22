package com.cinepulse.app.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import com.cinepulse.app.model.MovieCardItem
import com.cinepulse.app.model.UserMovieRequest
import com.cinepulse.app.model.WatchProgressItem
import com.cinepulse.app.model.WatchlistBackupPayload
import com.cinepulse.app.model.WatchlistFolder
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

@Entity(tableName = "watchlist_items")
data class WatchlistEntity(
    @PrimaryKey val path: String,
    val movieJson: String,
    val folder: String,
    val addedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "watch_progress")
data class WatchProgressEntity(
    @PrimaryKey val path: String,
    val movieJson: String,
    val episodeId: String? = null,
    val episodeIdx: Int? = null,
    val episodeLabel: String? = null,
    val quality: Int? = null,
    val audio: String? = null,
    val progressSeconds: Long = 0L,
    val durationSeconds: Long = 0L,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "movie_requests")
data class MovieRequestEntity(
    @PrimaryKey val id: String,
    val title: String,
    val type: String,
    val language: String,
    val notes: String,
    val status: String,
    val createdAt: Long
)

@Entity(tableName = "recent_searches")
data class RecentSearchEntity(
    @PrimaryKey val query: String,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "booked_releases")
data class BookedReleaseEntity(
    @PrimaryKey val id: String,
    val bookedAt: Long = System.currentTimeMillis()
)

@Dao
interface CinePulseDao {
    @Query("SELECT * FROM watchlist_items ORDER BY addedAt DESC")
    fun observeWatchlist(): Flow<List<WatchlistEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWatchlist(entity: WatchlistEntity)

    @Query("DELETE FROM watchlist_items WHERE path = :path")
    suspend fun deleteWatchlistByPath(path: String)

    @Query("SELECT * FROM watch_progress ORDER BY updatedAt DESC LIMIT 40")
    fun observeWatchProgress(): Flow<List<WatchProgressEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWatchProgress(entity: WatchProgressEntity)

    @Query("DELETE FROM watch_progress")
    suspend fun clearWatchProgress()

    @Query("SELECT * FROM movie_requests ORDER BY createdAt DESC LIMIT 30")
    fun observeMovieRequests(): Flow<List<MovieRequestEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMovieRequest(entity: MovieRequestEntity)

    @Query("SELECT * FROM recent_searches ORDER BY updatedAt DESC LIMIT 12")
    fun observeRecentSearches(): Flow<List<RecentSearchEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRecentSearch(entity: RecentSearchEntity)

    @Query("DELETE FROM recent_searches")
    suspend fun clearRecentSearches()

    @Query("SELECT * FROM booked_releases")
    fun observeBookedReleases(): Flow<List<BookedReleaseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertBookedRelease(entity: BookedReleaseEntity)

    @Query("DELETE FROM booked_releases WHERE id = :id")
    suspend fun deleteBookedRelease(id: String)
}

@Database(
    entities = [
        WatchlistEntity::class,
        WatchProgressEntity::class,
        MovieRequestEntity::class,
        RecentSearchEntity::class,
        BookedReleaseEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class CinePulseDatabase : RoomDatabase() {
    abstract fun dao(): CinePulseDao

    companion object {
        @Volatile
        private var INSTANCE: CinePulseDatabase? = null

        fun getInstance(context: Context): CinePulseDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    CinePulseDatabase::class.java,
                    "cinepulse_local.db"
                ).fallbackToDestructiveMigration(dropAllTables = true).build().also {
                    INSTANCE = it
                }
            }
        }
    }
}

class LocalPersistenceRepository(
    private val dao: CinePulseDao,
    private val json: Json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
) {
    val watchlist: Flow<List<MovieCardItem>> = dao.observeWatchlist().map { list ->
        list.mapNotNull { entity ->
            runCatching {
                json.decodeFromString<MovieCardItem>(entity.movieJson).copy(folder = entity.folder)
            }.getOrNull()
        }
    }

    val continueWatching: Flow<List<WatchProgressItem>> = dao.observeWatchProgress().map { list ->
        list.mapNotNull { entity ->
            runCatching {
                val movie = json.decodeFromString<MovieCardItem>(entity.movieJson)
                WatchProgressItem(
                    movie = movie,
                    episodeId = entity.episodeId,
                    episodeIdx = entity.episodeIdx,
                    episodeLabel = entity.episodeLabel,
                    quality = entity.quality,
                    audio = entity.audio,
                    updatedAt = entity.updatedAt,
                    progressSeconds = entity.progressSeconds,
                    durationSeconds = entity.durationSeconds
                )
            }.getOrNull()
        }
    }

    val movieRequests: Flow<List<UserMovieRequest>> = dao.observeMovieRequests().map { list ->
        list.map {
            UserMovieRequest(
                id = it.id,
                title = it.title,
                type = it.type,
                language = it.language,
                notes = it.notes,
                status = it.status,
                createdAt = it.createdAt
            )
        }
    }

    val recentSearches: Flow<List<String>> = dao.observeRecentSearches().map { list ->
        list.map { it.query }
    }

    val bookedReleaseIds: Flow<Set<String>> = dao.observeBookedReleases().map { list ->
        list.map { it.id }.toSet()
    }

    suspend fun toggleWatchlist(movie: MovieCardItem, folder: WatchlistFolder, currentlyInList: Boolean) {
        if (currentlyInList && (movie.folder == null || movie.folder == folder.id)) {
            dao.deleteWatchlistByPath(movie.path)
        } else {
            val saved = movie.copy(folder = folder.id)
            dao.upsertWatchlist(
                WatchlistEntity(
                    path = saved.path,
                    movieJson = json.encodeToString(saved),
                    folder = folder.id,
                    addedAt = System.currentTimeMillis()
                )
            )
        }
    }

    suspend fun moveWatchlistFolder(movie: MovieCardItem, folder: WatchlistFolder) {
        val saved = movie.copy(folder = folder.id)
        dao.upsertWatchlist(
            WatchlistEntity(
                path = saved.path,
                movieJson = json.encodeToString(saved),
                folder = folder.id,
                addedAt = System.currentTimeMillis()
            )
        )
    }

    suspend fun removeFromWatchlist(path: String) {
        dao.deleteWatchlistByPath(path)
    }

    suspend fun recordWatchProgress(progress: WatchProgressItem) {
        dao.upsertWatchProgress(
            WatchProgressEntity(
                path = progress.movie.path,
                movieJson = json.encodeToString(progress.movie),
                episodeId = progress.episodeId,
                episodeIdx = progress.episodeIdx,
                episodeLabel = progress.episodeLabel,
                quality = progress.quality,
                audio = progress.audio,
                progressSeconds = progress.progressSeconds,
                durationSeconds = progress.durationSeconds,
                updatedAt = progress.updatedAt
            )
        )
    }

    suspend fun clearWatchHistory() {
        dao.clearWatchProgress()
    }

    suspend fun addMovieRequest(title: String, type: String, language: String, notes: String) {
        val id = "req-${System.currentTimeMillis()}"
        dao.insertMovieRequest(
            MovieRequestEntity(
                id = id,
                title = title.trim(),
                type = type,
                language = language.trim(),
                notes = notes.trim(),
                status = "Queued",
                createdAt = System.currentTimeMillis()
            )
        )
    }

    suspend fun saveRecentSearch(query: String) {
        val clean = query.trim()
        if (clean.isNotEmpty()) {
            dao.upsertRecentSearch(RecentSearchEntity(query = clean, updatedAt = System.currentTimeMillis()))
        }
    }

    suspend fun clearRecentSearches() {
        dao.clearRecentSearches()
    }

    suspend fun toggleBookedRelease(id: String, isBooked: Boolean) {
        if (isBooked) {
            dao.deleteBookedRelease(id)
        } else {
            dao.insertBookedRelease(BookedReleaseEntity(id = id))
        }
    }

    suspend fun exportBackupJson(): String {
        val wl = watchlist.first()
        val cw = continueWatching.first()
        return json.encodeToString(
            WatchlistBackupPayload(
                version = 1,
                exportedAt = System.currentTimeMillis(),
                watchlist = wl,
                continueWatching = cw
            )
        )
    }

    suspend fun importBackupJson(rawJson: String): Int {
        val payload = json.decodeFromString<WatchlistBackupPayload>(rawJson)
        var count = 0
        for (movie in payload.watchlist) {
            val folder = movie.folder ?: WatchlistFolder.FAVORITES.id
            dao.upsertWatchlist(
                WatchlistEntity(
                    path = movie.path,
                    movieJson = json.encodeToString(movie.copy(folder = folder)),
                    folder = folder,
                    addedAt = System.currentTimeMillis()
                )
            )
            count++
        }
        for (entry in payload.continueWatching) {
            recordWatchProgress(entry)
        }
        return count
    }
}
