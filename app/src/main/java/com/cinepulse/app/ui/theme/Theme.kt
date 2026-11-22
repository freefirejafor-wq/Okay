package com.cinepulse.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.cinepulse.app.R

val ObsidianBg = Color(0xFF0C0E12)
val DeepCinemaBlack = Color(0xFF0A0A0A)
val CardSurface = Color(0xFF14171D)
val CardSurfaceAlt = Color(0xFF16181E)
val ElevatedSurface = Color(0xFF1E232C)
val SearchBarSurface = Color(0xFF22252B)
val CrimsonPrimary = Color(0xFFDC2626)
val CrimsonBright = Color(0xFFEF4444)
val EmeraldMint = Color(0xFF00E68A)
val CyanAccent = Color(0xFF12D6DF)
val AmberStar = Color(0xFFFBBF24)
val SubtleBorder = Color(0x14FFFFFF)
val TextPrimary = Color(0xFFF8FAFC)
val TextSecondary = Color(0xFF94A3B8)

val OutfitFont = FontFamily(
    Font(R.font.outfit, FontWeight.SemiBold),
    Font(R.font.outfit, FontWeight.Bold),
    Font(R.font.outfit, FontWeight.ExtraBold)
)

val BodyFont = FontFamily(
    Font(R.font.plus_jakarta_sans, FontWeight.Normal),
    Font(R.font.plus_jakarta_sans, FontWeight.Medium),
    Font(R.font.plus_jakarta_sans, FontWeight.SemiBold),
    Font(R.font.plus_jakarta_sans, FontWeight.Bold),
    Font(R.font.hind_siliguri, FontWeight.Normal)
)

val BanglaDisplayFont = FontFamily(
    Font(R.font.hind_siliguri, FontWeight.Medium),
    Font(R.font.hind_siliguri, FontWeight.Bold)
)

val MonoFont = FontFamily(
    Font(R.font.jetbrains_mono, FontWeight.Normal),
    Font(R.font.jetbrains_mono, FontWeight.SemiBold)
)

private val CinePulseColorScheme = darkColorScheme(
    primary = CrimsonPrimary,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF7F1D1D),
    onPrimaryContainer = Color.White,
    secondary = EmeraldMint,
    onSecondary = Color(0xFF050505),
    secondaryContainer = Color(0xFF0B3B2B),
    onSecondaryContainer = EmeraldMint,
    tertiary = AmberStar,
    onTertiary = Color(0xFF1A1200),
    background = ObsidianBg,
    onBackground = TextPrimary,
    surface = CardSurface,
    onSurface = TextPrimary,
    surfaceVariant = CardSurfaceAlt,
    onSurfaceVariant = TextSecondary,
    outline = SubtleBorder
)

val CinePulseTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = OutfitFont,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 28.sp,
        lineHeight = 34.sp
    ),
    headlineSmall = TextStyle(
        fontFamily = OutfitFont,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp
    ),
    titleMedium = TextStyle(
        fontFamily = OutfitFont,
        fontWeight = FontWeight.Bold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    titleSmall = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.Bold,
        fontSize = 14.sp,
        lineHeight = 19.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 19.sp
    ),
    bodySmall = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.Normal,
        fontSize = 11.5.sp,
        lineHeight = 16.sp
    ),
    labelMedium = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp
    ),
    labelSmall = TextStyle(
        fontFamily = MonoFont,
        fontWeight = FontWeight.SemiBold,
        fontSize = 10.sp,
        lineHeight = 13.sp
    )
)

@Composable
fun CinePulseTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CinePulseColorScheme,
        typography = CinePulseTypography,
        content = content
    )
}
