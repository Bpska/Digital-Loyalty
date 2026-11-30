"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PushNotificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushNotificationService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const app_1 = require("firebase-admin/app");
const messaging_1 = require("firebase-admin/messaging");
let PushNotificationService = PushNotificationService_1 = class PushNotificationService {
    config;
    logger = new common_1.Logger(PushNotificationService_1.name);
    isConfigured;
    messaging = null;
    constructor(config) {
        this.config = config;
        const serviceAccount = this.config.get('FCM_SERVICE_ACCOUNT_JSON');
        this.isConfigured = !!serviceAccount;
        if (this.isConfigured) {
            try {
                const app = (0, app_1.initializeApp)({
                    credential: (0, app_1.cert)(JSON.parse(serviceAccount)),
                });
                this.messaging = (0, messaging_1.getMessaging)(app);
                this.logger.log('[FCM] Firebase Admin SDK initialized.');
            }
            catch (err) {
                this.logger.error('[FCM] Failed to initialize Firebase Admin SDK:', err);
                this.messaging = null;
            }
        }
        else {
            this.logger.warn('[FCM] FCM_SERVICE_ACCOUNT_JSON is not set. Push notifications are disabled.');
        }
    }
    async sendToDevice(fcmToken, payload) {
        if (!this.messaging) {
            this.logger.debug(`[FCM] (disabled) Would send to ${fcmToken}: ${payload.title}`);
            return false;
        }
        try {
            const message = {
                token: fcmToken,
                notification: { title: payload.title, body: payload.body, ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}) },
                data: payload.data ?? {},
                android: { priority: 'high' },
                apns: { payload: { aps: { sound: 'default', badge: 1 } } },
            };
            await this.messaging.send(message);
            this.logger.log(`[FCM] Sent to ${fcmToken.slice(0, 10)}...: ${payload.title}`);
            return true;
        }
        catch (error) {
            this.logger.error(`[FCM] Failed to send to ${fcmToken.slice(0, 10)}...:`, error);
            return false;
        }
    }
    async sendToMultipleDevices(fcmTokens, payload) {
        if (!this.messaging || fcmTokens.length === 0) {
            return { successCount: 0, failureCount: 0 };
        }
        const results = await Promise.allSettled(fcmTokens.map((token) => this.sendToDevice(token, payload)));
        const successCount = results.filter((r) => r.status === 'fulfilled' && r.value).length;
        const failureCount = results.length - successCount;
        this.logger.log(`[FCM] Batch: ${successCount} sent, ${failureCount} failed.`);
        return { successCount, failureCount };
    }
    async sendToTopic(topic, payload) {
        if (!this.messaging) {
            this.logger.debug(`[FCM] (disabled) Would send to topic ${topic}: ${payload.title}`);
            return false;
        }
        try {
            await this.messaging.send({
                topic,
                notification: { title: payload.title, body: payload.body },
                data: payload.data ?? {},
            });
            this.logger.log(`[FCM] Sent to topic ${topic}: ${payload.title}`);
            return true;
        }
        catch (error) {
            this.logger.error(`[FCM] Failed to send to topic ${topic}:`, error);
            return false;
        }
    }
    async subscribeToTopic(fcmToken, topic) {
        if (!this.messaging)
            return;
        try {
            await this.messaging.subscribeToTopic([fcmToken], topic);
            this.logger.debug(`[FCM] Subscribed ${fcmToken.slice(0, 10)}... to topic ${topic}`);
        }
        catch (error) {
            this.logger.error(`[FCM] Topic subscribe error:`, error);
        }
    }
    async unsubscribeFromTopic(fcmToken, topic) {
        if (!this.messaging)
            return;
        try {
            await this.messaging.unsubscribeFromTopic([fcmToken], topic);
            this.logger.debug(`[FCM] Unsubscribed ${fcmToken.slice(0, 10)}... from topic ${topic}`);
        }
        catch (error) {
            this.logger.error(`[FCM] Topic unsubscribe error:`, error);
        }
    }
};
exports.PushNotificationService = PushNotificationService;
exports.PushNotificationService = PushNotificationService = PushNotificationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], PushNotificationService);
//# sourceMappingURL=push-notification.service.js.map