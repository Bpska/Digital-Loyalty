package com.example.scanloyal_customer

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import es.antonborri.home_widget.HomeWidgetPlugin

class HeyLaneWidget : GlanceAppWidget() {

    // Brand Colors:
    // Background dark green #0B3328
    // Action green #0CA268
    // Text white #FFFFFF
    private val darkGreen = Color(0xFF0B3328)
    private val actionGreen = Color(0xFF0CA268)
    private val white = Color(0xFFFFFFFF)
    private val softWhite = Color(0xB3FFFFFF)

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        // Safe read from HomeWidget preferences
        val prefs = HomeWidgetPlugin.getData(context)
        val points = prefs.getInt("points", 0)
        val nextReward = prefs.getString("next_reward", "Free coffee in 3 visits") ?: "Free coffee in 3 visits"

        // Deep link intents
        val scanIntent = Intent(Intent.ACTION_VIEW, Uri.parse("heylane://scan")).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val rewardsIntent = Intent(Intent.ACTION_VIEW, Uri.parse("heylane://rewards")).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        provideContent {
            Box(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(darkGreen)
                    .cornerRadius(16.dp)
                    .padding(16.dp)
            ) {
                Row(
                    modifier = GlanceModifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Left Column: Points & Next Reward (tapping navigates to heylane://rewards)
                    Column(
                        modifier = GlanceModifier
                            .defaultWeight()
                            .clickable(actionStartActivity(rewardsIntent)),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "HeyLane Points",
                            style = TextStyle(
                                color = ColorProvider(softWhite),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Normal
                            )
                        )
                        Spacer(modifier = GlanceModifier.height(4.dp))
                        Text(
                            text = "$points",
                            style = TextStyle(
                                color = ColorProvider(actionGreen),
                                fontSize = 28.sp,
                                fontWeight = FontWeight.Bold
                            )
                        )
                        Spacer(modifier = GlanceModifier.height(4.dp))
                        Text(
                            text = nextReward,
                            style = TextStyle(
                                color = ColorProvider(white),
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Normal
                            ),
                            maxLines = 1
                        )
                    }

                    Spacer(modifier = GlanceModifier.width(12.dp))

                    // Right Button: Scan QR (tapping navigates to heylane://scan)
                    Box(
                        modifier = GlanceModifier
                            .background(actionGreen)
                            .cornerRadius(12.dp)
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                            .clickable(actionStartActivity(scanIntent)),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "Scan QR",
                            style = TextStyle(
                                color = ColorProvider(white),
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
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
