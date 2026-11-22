package com.cinepulse.app

import android.app.Application
import com.cinepulse.app.data.DualSourceCatalogRepository
import com.cinepulse.app.data.local.CinePulseDatabase
import com.cinepulse.app.data.local.LocalPersistenceRepository
import com.cinepulse.app.data.remote.AutoBanglaSubtitleEngine
import com.cinepulse.app.data.remote.MovieBoxClient
import com.cinepulse.app.data.remote.MovieLinkBdClient
import com.cinepulse.app.data.remote.StaticDbLoader

class CinePulseApp : Application() {
    lateinit var localRepository: LocalPersistenceRepository
        private set
    lateinit var catalogRepository: DualSourceCatalogRepository
        private set
    lateinit var subtitleEngine: AutoBanglaSubtitleEngine
        private set

    override fun onCreate() {
        super.onCreate()
        val database = CinePulseDatabase.getInstance(this)
        localRepository = LocalPersistenceRepository(database.dao())

        val staticDb = StaticDbLoader(this)
        val movieBoxClient = MovieBoxClient()
        val movieLinkBdClient = MovieLinkBdClient()

        catalogRepository = DualSourceCatalogRepository(
            staticDb = staticDb,
            movieBoxClient = movieBoxClient,
            movieLinkBdClient = movieLinkBdClient
        )
        subtitleEngine = AutoBanglaSubtitleEngine(movieBoxClient)
    }
}
