package com.example.scanloyal_customer

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

class HeyLaneWidget : GlanceAppWidget() {

    private val pillBg = Color(0xFFFAF9F5)
    private val brandEmerald = Color(0xFF0D503C)
    private val softEmerald = Color(0xFFEAF4F0)
    private val textDark = Color(0xFF14211C)
    private val textMuted = Color(0xFF5A6B64)

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val mapIntent = Intent(Intent.ACTION_VIEW, Uri.parse("heylane://map"), context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val scanIntent = Intent(Intent.ACTION_VIEW, Uri.parse("heylane://scan"), context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }

        provideContent {
            Box(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(brandEmerald)
                    .cornerRadius(28.dp)
                    .padding(2.dp),
                contentAlignment = Alignment.Center
            ) {
                Row(
                    modifier = GlanceModifier
                        .fillMaxSize()
                        .background(pillBg)
                        .cornerRadius(26.dp)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // HeyLane Logo (opens Lane Map)
                    Box(
                        modifier = GlanceModifier
                            .size(36.dp)
                            .cornerRadius(18.dp)
                            .clickable(actionStartActivity(mapIntent)),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            provider = ImageProvider(R.mipmap.ic_launcher),
                            contentDescription = "HeyLane",
                            modifier = GlanceModifier.size(32.dp).cornerRadius(16.dp)
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(8.dp))

                    // Google-style Search Bar Area (opens Lane Map directly)
                    Row(
                        modifier = GlanceModifier
                            .defaultWeight()
                            .height(38.dp)
                            .background(softEmerald)
                            .cornerRadius(19.dp)
                            .padding(horizontal = 12.dp)
                            .clickable(actionStartActivity(mapIntent)),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Image(
                            provider = ImageProvider(R.drawable.ic_widget_search),
                            contentDescription = "Search Lane Map",
                            modifier = GlanceModifier.size(18.dp)
                        )
                        Spacer(modifier = GlanceModifier.width(8.dp))
                        Text(
                            text = "Search HeyLane Map...",
                            style = TextStyle(
                                color = ColorProvider(textMuted),
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            maxLines = 1
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(8.dp))

                    // Small QR Scanner Button (opens QR Scanner directly)
                    Box(
                        modifier = GlanceModifier
                            .size(38.dp)
                            .background(brandEmerald)
                            .cornerRadius(19.dp)
                            .clickable(actionStartActivity(scanIntent)),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            provider = ImageProvider(R.drawable.ic_widget_qr_scanner),
                            contentDescription = "Scan QR",
                            modifier = GlanceModifier.size(20.dp)
                        )
                    }
                }
            }
        }
    }
}

class HeyLaneWidgetProvider : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HeyLaneWidget()
}
