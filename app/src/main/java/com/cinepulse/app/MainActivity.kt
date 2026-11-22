package com.cinepulse.app

import android.app.DownloadManager
import android.app.PictureInPictureParams
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.speech.RecognizerIntent
import android.util.Rational
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.lifecycle.lifecycleScope
import com.cinepulse.app.ui.CinePulseRootScreen
import com.cinepulse.app.ui.theme.CinePulseTheme
import com.cinepulse.app.viewmodel.CinePulseViewModel
import kotlinx.coroutines.launch
import java.util.Locale

class MainActivity : ComponentActivity() {

    private val viewModel: CinePulseViewModel by viewModels()

    private val voiceSearchLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK) {
            val spoken = result.data
                ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                ?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                viewModel.submitSearch(spoken)
            }
        }
    }

    private val exportBackupLauncher = registerForActivityResult(
        ActivityResultContracts.CreateDocument("application/json")
    ) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        lifecycleScope.launch {
            runCatching {
                val json = viewModel.exportBackupJson()
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(json.toByteArray(Charsets.UTF_8))
                }
            }.onSuccess {
                viewModel.showSnackbar("Watchlist ব্যাকআপ সেভ হয়েছে ✓")
            }.onFailure {
                viewModel.showSnackbar("ব্যাকআপ সেভ করা যায়নি")
            }
        }
    }

    private val importBackupLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        lifecycleScope.launch {
            runCatching {
                contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }.orEmpty()
            }.onSuccess { raw ->
                if (raw.isNotBlank()) viewModel.importBackupJson(raw)
            }.onFailure {
                viewModel.showSnackbar("ফাইল খোলা যায়নি")
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.parseColor("#101319"))
        )

        setContent {
            CinePulseTheme {
                CinePulseRootScreen(
                    viewModel = viewModel,
                    onVoiceSearchClick = ::launchVoiceSearch,
                    onExportBackupClick = {
                        exportBackupLauncher.launch("cinepulse-watchlist-backup.json")
                    },
                    onImportBackupClick = {
                        importBackupLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
                    },
                    onEnterPip = ::triggerPipMode,
                    onDownloadFile = ::enqueueDirectDownload
                )
            }
        }
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        val detail = viewModel.detailState.value
        if (detail.showDetailModal && detail.episodes.getOrNull(detail.activeEpisodeIdx)?.sources?.isNotEmpty() == true) {
            triggerPipMode()
        }
    }

    private fun triggerPipMode() {
        runCatching {
            val params = PictureInPictureParams.Builder()
                .setAspectRatio(Rational(16, 9))
                .build()
            enterPictureInPictureMode(params)
        }
    }

    private fun launchVoiceSearch() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
            putExtra(RecognizerIntent.EXTRA_PROMPT, "মুভি বা সিরিজের নাম বলুন...")
        }
        runCatching {
            voiceSearchLauncher.launch(intent)
        }.onFailure {
            viewModel.showSnackbar("ভয়েস সার্চ সাপোর্ট পাওয়া যায়নি")
        }
    }

    private fun enqueueDirectDownload(url: String, fileName: String, referer: String?) {
        val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").take(80)
        runCatching {
            val request = DownloadManager.Request(Uri.parse(url))
                .setTitle(safeName)
                .setDescription("Downloading via CinePulse")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeName)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(true)
            if (!referer.isNullOrBlank()) {
                request.addRequestHeader("Referer", referer)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            viewModel.showSnackbar("ডাউনলোড শুরু হয়েছে: $safeName")
        }.onFailure {
            runCatching {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            }.onFailure {
                viewModel.showSnackbar("ডাউনলোড শুরু করা যায়নি")
            }
        }
    }
}
