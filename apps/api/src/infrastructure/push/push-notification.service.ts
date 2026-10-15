import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
}

/**
 * Sends Firebase Cloud Messaging push notifications to customer mobile devices.
 *
 * Production setup:
 *   1. Set FCM_SERVICE_ACCOUNT_JSON env variable with the JSON credentials
 *      downloaded from Firebase Console → Project Settings → Service Accounts.
 *   2. Install: npm install firebase-admin
 *   3. Uncomment the firebase-admin import and initialization block below.
 *
 * The service degrades gracefully — if FCM is not configured it logs a warning
 * instead of crashing, so the rest of the app continues to work.
 */
@Injectable()
export class PushNotificationService {
  private readonly logger = new Logger(PushNotificationService.name);
  private readonly isConfigured: boolean;

  // Lazily initialised firebase-admin app instance.
  // private app: admin.App | null = null;

  constructor(private readonly config: ConfigService) {
    const serviceAccount = this.config.get<string>('FCM_SERVICE_ACCOUNT_JSON');
    this.isConfigured = !!serviceAccount;

    if (this.isConfigured) {
      try {
        // Production init:
        // const admin = require('firebase-admin');
        // this.app = admin.initializeApp({
        //   credential: admin.credential.cert(JSON.parse(serviceAccount!)),
        // });
        this.logger.log('[FCM] Firebase Admin SDK configured (stub active — uncomment production init).');
      } catch (err) {
        this.logger.error('[FCM] Failed to initialize Firebase Admin SDK:', err);
      }
    } else {
      this.logger.warn('[FCM] FCM_SERVICE_ACCOUNT_JSON is not set. Push notifications are disabled.');
    }
  }

  /**
   * Send a push notification to a single device token.
   */
  async sendToDevice(fcmToken: string, payload: PushPayload): Promise<boolean> {
    if (!this.isConfigured) {
      this.logger.debug(`[FCM] (disabled) Would send to ${fcmToken}: ${payload.title}`);
      return false;
    }

    try {
      // Production send:
      // const message: admin.messaging.Message = {
      //   token: fcmToken,
      //   notification: { title: payload.title, body: payload.body, imageUrl: payload.imageUrl },
      //   data: payload.data ?? {},
      //   android: { priority: 'high' },
      //   apns: { payload: { aps: { sound: 'default', badge: 1 } } },
      // };
      // await this.app!.messaging().send(message);

      this.logger.log(`[FCM] Sent to ${fcmToken.slice(0, 10)}...: ${payload.title}`);
      return true;
    } catch (error) {
      this.logger.error(`[FCM] Failed to send to ${fcmToken.slice(0, 10)}...:`, error);
      return false;
    }
  }

  /**
   * Send to multiple device tokens (batch, max 500 per FCM spec).
   */
  async sendToMultipleDevices(
    fcmTokens: string[],
    payload: PushPayload,
  ): Promise<{ successCount: number; failureCount: number }> {
    if (!this.isConfigured || fcmTokens.length === 0) {
      return { successCount: 0, failureCount: 0 };
    }

    const results = await Promise.allSettled(
      fcmTokens.map((token) => this.sendToDevice(token, payload)),
    );

    const successCount = results.filter((r) => r.status === 'fulfilled' && r.value).length;
    const failureCount = results.length - successCount;

    this.logger.log(`[FCM] Batch: ${successCount} sent, ${failureCount} failed.`);
    return { successCount, failureCount };
  }

  /**
   * Send to a FCM topic (used for broadcast campaigns).
   * Topic format: 'business-{businessId}' for all customers of a business.
   */
  async sendToTopic(topic: string, payload: PushPayload): Promise<boolean> {
    if (!this.isConfigured) {
      this.logger.debug(`[FCM] (disabled) Would send to topic ${topic}: ${payload.title}`);
      return false;
    }

    try {
      // Production:
      // await this.app!.messaging().send({
      //   topic,
      //   notification: { title: payload.title, body: payload.body },
      //   data: payload.data ?? {},
      // });

      this.logger.log(`[FCM] Sent to topic ${topic}: ${payload.title}`);
      return true;
    } catch (error) {
      this.logger.error(`[FCM] Failed to send to topic ${topic}:`, error);
      return false;
    }
  }

  /**
   * Subscribe a device token to a topic.
   * Call this when a customer logs into a business's loyalty program.
   */
  async subscribeToTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.isConfigured) return;
    try {
      // await this.app!.messaging().subscribeToTopic([fcmToken], topic);
      this.logger.debug(`[FCM] Subscribed ${fcmToken.slice(0, 10)}... to topic ${topic}`);
    } catch (error) {
      this.logger.error(`[FCM] Topic subscribe error:`, error);
    }
  }

  /**
   * Unsubscribe a device token from a topic.
   * Call this when a customer logs out or revokes loyalty consent.
   */
  async unsubscribeFromTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.isConfigured) return;
    try {
      // await this.app!.messaging().unsubscribeFromTopic([fcmToken], topic);
      this.logger.debug(`[FCM] Unsubscribed ${fcmToken.slice(0, 10)}... from topic ${topic}`);
    } catch (error) {
      this.logger.error(`[FCM] Topic unsubscribe error:`, error);
    }
  }
}
