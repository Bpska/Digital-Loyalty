import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert, App } from 'firebase-admin/app';
import { getMessaging, Messaging, Message } from 'firebase-admin/messaging';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
}

@Injectable()
export class PushNotificationService {
  private readonly logger = new Logger(PushNotificationService.name);
  private readonly isConfigured: boolean;
  private messaging: Messaging | null = null;

  constructor(private readonly config: ConfigService) {
    const serviceAccount = this.config.get<string>('FCM_SERVICE_ACCOUNT_JSON');
    this.isConfigured = !!serviceAccount;

    if (this.isConfigured) {
      try {
        const app: App = initializeApp({
          credential: cert(JSON.parse(serviceAccount!)),
        });
        this.messaging = getMessaging(app);
        this.logger.log('[FCM] Firebase Admin SDK initialized.');
      } catch (err) {
        this.logger.error('[FCM] Failed to initialize Firebase Admin SDK:', err);
        this.messaging = null;
      }
    } else {
      this.logger.warn('[FCM] FCM_SERVICE_ACCOUNT_JSON is not set. Push notifications are disabled.');
    }
  }

  async sendToDevice(fcmToken: string, payload: PushPayload): Promise<boolean> {
    if (!this.messaging) {
      this.logger.debug(`[FCM] (disabled) Would send to ${fcmToken}: ${payload.title}`);
      return false;
    }

    try {
      const message: Message = {
        token: fcmToken,
        notification: { title: payload.title, body: payload.body, ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}) },
        data: payload.data ?? {},
        android: { priority: 'high', notification: { channelId: 'heylane_notifications', sound: 'default', defaultSound: true, defaultVibrateTimings: true, priority: 'high', visibility: 'public' } },
        apns: { payload: { aps: { sound: 'default', badge: 1 } } },
      };
      await this.messaging.send(message);
      this.logger.log(`[FCM] Sent to ${fcmToken.slice(0, 10)}...: ${payload.title}`);
      return true;
    } catch (error) {
      this.logger.error(`[FCM] Failed to send to ${fcmToken.slice(0, 10)}...:`, error);
      return false;
    }
  }

  async sendToMultipleDevices(
    fcmTokens: string[],
    payload: PushPayload,
  ): Promise<{ successCount: number; failureCount: number }> {
    if (!this.messaging || fcmTokens.length === 0) {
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

  async sendToTopic(topic: string, payload: PushPayload): Promise<boolean> {
    if (!this.messaging) {
      this.logger.debug(`[FCM] (disabled) Would send to topic ${topic}: ${payload.title}`);
      return false;
    }

    try {
      await this.messaging.send({
        topic,
        notification: { title: payload.title, body: payload.body },
        data: payload.data ?? {},
        android: { priority: 'high', notification: { channelId: 'heylane_notifications', sound: 'default' } },
        apns: { payload: { aps: { sound: 'default' } } },
      });
      this.logger.log(`[FCM] Sent to topic ${topic}: ${payload.title}`);
      return true;
    } catch (error) {
      this.logger.error(`[FCM] Failed to send to topic ${topic}:`, error);
      return false;
    }
  }

  async subscribeToTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.messaging) return;
    try {
      await this.messaging.subscribeToTopic([fcmToken], topic);
      this.logger.debug(`[FCM] Subscribed ${fcmToken.slice(0, 10)}... to topic ${topic}`);
    } catch (error) {
      this.logger.error(`[FCM] Topic subscribe error:`, error);
    }
  }

  async unsubscribeFromTopic(fcmToken: string, topic: string): Promise<void> {
    if (!this.messaging) return;
    try {
      await this.messaging.unsubscribeFromTopic([fcmToken], topic);
      this.logger.debug(`[FCM] Unsubscribed ${fcmToken.slice(0, 10)}... from topic ${topic}`);
    } catch (error) {
      this.logger.error(`[FCM] Topic unsubscribe error:`, error);
    }
  }
}
